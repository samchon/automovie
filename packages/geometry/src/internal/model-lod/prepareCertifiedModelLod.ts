import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";
import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import { listRepeatedParts } from "../render-inventory/listRepeatedParts";
import { measureModelLocalBounds } from "../render-inventory/measureModelLocalBounds";
import { measureRenderModel } from "../render-inventory/measureRenderModel";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import type { ICertifiedModelLodRequest } from "./ICertifiedModelLodRequest";
import type { ICertifiedModelLodTier } from "./ICertifiedModelLodTier";

const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;

/**
 * Prepare camera-independent certified LOD variants for a model (#8763).
 *
 * - Skips all reduction and certification work when `expectedUses < minUses` so
 *   single-use unprofitable models stay full with zero preparation cost.
 * - Shares reduction and `#8133` certification once per unique rigid repeated part
 *   via `listRepeatedParts(model)`.
 * - Keeps skinned, morph-target, non-indexed, or uncertified parts at full original
 *   geometry so semantic, picking, contact, and physical originals stay intact.
 */
export function prepareCertifiedModelLod(
  request: ICertifiedModelLodRequest,
): ICertifiedModelLod {
  const { model, errors, expectedUses, lockedVerticesByPart, faceGroupsByPart } =
    request;
  const minUses: number = request.minUses ?? 2;
  const originalCost = measureRenderModel(model, null);
  const bounds = measureModelLocalBounds(model);
  const sortedErrors: number[] = [...new Set(errors)]
    .filter((e: number): boolean => Number.isFinite(e) && e > 0)
    .sort((a: number, b: number): number => a - b);

  const digest: string = digestSha256Bytes(
    encodePlainContent({
      id: model.id,
      parts: model.parts.map((part) => ({
        id: part.id,
        material: part.material,
        attachedBone: part.attachedBone,
        transform: part.transform,
        geometry: part.geometry,
      })),
      errors: sortedErrors,
    }).bytes,
  );

  const repeats: Int32Array = listRepeatedParts(model);
  const uniqueIndices: number[] = [];
  for (let i: number = 0; i < model.parts.length; ++i) {
    if (repeats[i] === i) uniqueIndices.push(i);
  }

  if (!Number.isFinite(expectedUses) || expectedUses < minUses) {
    return {
      eligible: false,
      reason: "unprofitable",
      original: model,
      digest,
      bounds,
      originalTriangles: originalCost.triangles,
      originalBytes: originalCost.geometryBytes,
      uniquePartCount: uniqueIndices.length,
      uniquePartsReduced: 0,
      tiers: [],
    };
  }

  const reducibleUnique: number[] = uniqueIndices.filter((idx: number): boolean =>
    isReducibleRigidMeshPart(model.parts[idx]!),
  );
  if (reducibleUnique.length === 0 || sortedErrors.length === 0) {
    return {
      eligible: false,
      reason: "no_reducible_parts",
      original: model,
      digest,
      bounds,
      originalTriangles: originalCost.triangles,
      originalBytes: originalCost.geometryBytes,
      uniquePartCount: uniqueIndices.length,
      uniquePartsReduced: 0,
      tiers: [],
    };
  }

  const tiers: ICertifiedModelLodTier[] = [];
  let totalUniqueReduced: number = 0;

  for (const error of sortedErrors) {
    const reducedMeshByUnique = new Map<
      number,
      {
        readonly mesh: IAutoMovieMesh;
        readonly certificate: IReducedMeshCertificate;
      }
    >();

    for (const uniqueIdx of reducibleUnique) {
      const part: IAutoMovieModelPart = model.parts[uniqueIdx]!;
      if (part.geometry.type !== "mesh") continue;
      const mesh: IAutoMovieMesh = part.geometry.mesh;
      const indices = mesh.indices;
      if (!indices || indices.length < 3) continue;
      const scaleMax: number = maxPartScale(part);
      // Scale error inversely by max part axis scale so world/model-space displacement stays bounded.
      const localError: number = scaleMax > 0 ? error / scaleMax : error;
      const result = AutoMovieGeometryMeshReduction.reduceCertified({
        positions: mesh.positions,
        indices,
        error: localError,
        lockedVertices: lockedVerticesByPart?.[part.id],
        faceGroups: faceGroupsByPart?.[part.id],
        expectedUses,
        minUses,
      });
      ++totalUniqueReduced;
      if (!result.reduced || !result.certificate.certified) continue;
      if (result.reduced.indices.length >= indices.length) continue;

      const compacted: IAutoMovieMesh = compactMeshAttributes(
        mesh,
        result.reduced.vertices,
        result.reduced.indices,
      );
      const scaledCertificate: IReducedMeshCertificate =
        scaleMax === 1
          ? result.certificate
          : {
              ...result.certificate,
              requestedError: error,
              forwardError: result.certificate.forwardError * scaleMax * OUTWARD_SCALE,
              reverseError: result.certificate.reverseError * scaleMax * OUTWARD_SCALE,
              twoSidedError: result.certificate.twoSidedError * scaleMax * OUTWARD_SCALE,
            };
      reducedMeshByUnique.set(uniqueIdx, {
        mesh: compacted,
        certificate: scaledCertificate,
      });
    }

    if (reducedMeshByUnique.size === 0) continue;

    let forwardError: number = 0;
    let reverseError: number = 0;
    let twoSidedError: number = 0;
    let maxNormalAngleDegrees: number = 0;
    let lockedVertexCount: number = 0;
    let subdivisions: number = 0;
    let reducedPartCount: number = 0;

    const tierParts: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart, idx: number): IAutoMovieModelPart => {
        const rep: number = repeats[idx]!;
        const entry = reducedMeshByUnique.get(rep);
        if (!entry) return part;
        ++reducedPartCount;
        if (rep === idx) {
          if (entry.certificate.forwardError > forwardError)
            forwardError = entry.certificate.forwardError;
          if (entry.certificate.reverseError > reverseError)
            reverseError = entry.certificate.reverseError;
          if (entry.certificate.twoSidedError > twoSidedError)
            twoSidedError = entry.certificate.twoSidedError;
          if (entry.certificate.maxNormalAngleDegrees > maxNormalAngleDegrees)
            maxNormalAngleDegrees = entry.certificate.maxNormalAngleDegrees;
          lockedVertexCount += entry.certificate.lockedVertexCount;
          subdivisions += entry.certificate.subdivisions;
        }
        return {
          ...part,
          geometry: {
            type: "mesh",
            mesh: entry.mesh,
          },
        };
      },
    );

    const tierModel: IAutoMovieModel = {
      ...model,
      parts: tierParts,
    };
    const tierCost = measureRenderModel(tierModel, null);
    if (tierCost.triangles >= originalCost.triangles) continue;

    const tierDigest: string = digestSha256Bytes(
      encodePlainContent({ digest, error, triangles: tierCost.triangles }).bytes,
    );
    const certificate: IReducedMeshCertificate = {
      certified: true,
      reason: "certified",
      requestedError: error,
      forwardError,
      reverseError,
      twoSidedError,
      maxNormalAngleDegrees,
      lockedVertexCount,
      sourceTriangleCount: originalCost.triangles,
      reducedTriangleCount: tierCost.triangles,
      subdivisions,
      bounds,
      digest: tierDigest,
    };
    tiers.push({
      error,
      model: tierModel,
      certificate,
      originalTriangles: originalCost.triangles,
      reducedTriangles: tierCost.triangles,
      originalBytes: originalCost.geometryBytes,
      reducedBytes: tierCost.geometryBytes,
      reducedPartCount,
    });
  }

  return {
    eligible: tiers.length > 0,
    reason: tiers.length > 0 ? "certified" : "no_certified_tiers",
    original: model,
    digest,
    bounds,
    originalTriangles: originalCost.triangles,
    originalBytes: originalCost.geometryBytes,
    uniquePartCount: uniqueIndices.length,
    uniquePartsReduced: totalUniqueReduced,
    tiers,
  };
}

function isReducibleRigidMeshPart(part: IAutoMovieModelPart): boolean {
  if (part.geometry.type !== "mesh") return false;
  const { mesh } = part.geometry;
  if (mesh.skin !== null) return false;
  if (mesh.targets && mesh.targets.length > 0) return false;
  if (!mesh.indices || mesh.indices.length < 12) return false;
  return true;
}

function maxPartScale(part: IAutoMovieModelPart): number {
  const s = part.transform?.scale;
  if (!s) return 1;
  return Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
}

function compactMeshAttributes(
  mesh: IAutoMovieMesh,
  vertices: readonly number[],
  indices: readonly number[],
): IAutoMovieMesh {
  const count: number = vertices.length;
  const positions: Float32Array = new Float32Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const src: number = 3 * vertices[i]!;
    const dst: number = 3 * i;
    positions[dst] = mesh.positions[src]!;
    positions[dst + 1] = mesh.positions[src + 1]!;
    positions[dst + 2] = mesh.positions[src + 2]!;
  }
  let normals: Float32Array | null = null;
  if (mesh.normals) {
    normals = new Float32Array(3 * count);
    for (let i: number = 0; i < count; ++i) {
      const src: number = 3 * vertices[i]!;
      const dst: number = 3 * i;
      normals[dst] = mesh.normals[src]!;
      normals[dst + 1] = mesh.normals[src + 1]!;
      normals[dst + 2] = mesh.normals[src + 2]!;
    }
  }
  let uvs: Float32Array | null = null;
  if (mesh.uvs) {
    uvs = new Float32Array(2 * count);
    for (let i: number = 0; i < count; ++i) {
      const src: number = 2 * vertices[i]!;
      const dst: number = 2 * i;
      uvs[dst] = mesh.uvs[src]!;
      uvs[dst + 1] = mesh.uvs[src + 1]!;
    }
  }
  let colors: Float32Array | undefined;
  if (mesh.colors) {
    const stride: number = Math.round(mesh.colors.length / (mesh.positions.length / 3));
    colors = new Float32Array(stride * count);
    for (let i: number = 0; i < count; ++i) {
      const src: number = stride * vertices[i]!;
      const dst: number = stride * i;
      for (let k: number = 0; k < stride; ++k) colors[dst + k] = mesh.colors[src + k]!;
    }
  }
  const indexArray: Uint16Array | Uint32Array =
    count <= 65535 ? new Uint16Array(indices) : new Uint32Array(indices);
  return {
    positions,
    normals,
    uvs,
    indices: indexArray,
    skin: null,
    ...(colors !== undefined && { colors }),
  };
}
