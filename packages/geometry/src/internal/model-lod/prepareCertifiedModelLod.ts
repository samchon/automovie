import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import { atanBinary64 } from "../binary64/binary64Operations/atanBinary64";
import { tanBinary64 } from "../binary64/binary64Operations/tanBinary64";
import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";
import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import { listRepeatedParts } from "../render-inventory/listRepeatedParts";
import { measureModelLocalBounds } from "../render-inventory/measureModelLocalBounds";
import { measureRenderModel } from "../render-inventory/measureRenderModel";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import type { ICertifiedModelLodRequest } from "./ICertifiedModelLodRequest";
import type { ICertifiedModelLodTier } from "./ICertifiedModelLodTier";
import { findAttributeViolatingVertices } from "./findAttributeViolatingVertices";

const OUTWARD_SCALE: number = 1 + 4 * Number.EPSILON;
const DEG2RAD: number = Math.PI / 180;
const RAD2DEG: number = 180 / Math.PI;

/**
 * Prepare camera-independent certified LOD variants for a model (#8763).
 *
 * - Skips all reduction and certification work when `expectedUses < minUses` so
 *   single-use unprofitable models stay full with zero preparation cost.
 * - Snapshots per-part iterable locks and face groups once up front across all tiers.
 * - Separates repeated parts whenever scale, locked vertices, or face groups differ,
 *   while sharing one reduction/certification per compatible group.
 * - Verifies per-vertex color, normal, UV, moreUvs, and reliefWeight preservation on
 *   all removed vertices (locking any attribute-bearing interior vertices before accepting).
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
    .filter((e: number): boolean => e > 0 && e < Infinity)
    .sort((a: number, b: number): number => a - b);

  // Snapshot iterable locks and face groups ONCE across all error tiers and include them in the digest.
  const partLocks: (readonly number[])[] = new Array<readonly number[]>(model.parts.length);
  const partGroups: (readonly number[] | undefined)[] = new Array<readonly number[] | undefined>(
    model.parts.length,
  );
  for (let i: number = 0; i < model.parts.length; ++i) {
    const partId: string = model.parts[i]!.id;
    const rawLocks: Iterable<number> | undefined = lockedVerticesByPart?.[partId];
    partLocks[i] = rawLocks !== undefined ? snapshotSortedLocks(rawLocks) : [];
    const rawGroups: ArrayLike<number> | undefined = faceGroupsByPart?.[partId];
    partGroups[i] = rawGroups !== undefined ? Array.from(rawGroups) : undefined;
  }

  const digest: string = digestSha256Bytes(
    encodePlainContent({
      id: model.id,
      parts: model.parts.map((part, idx) => ({
        id: part.id,
        material: part.material,
        attachedBone: part.attachedBone,
        transform: part.transform,
        geometry: part.geometry,
        lockedVertices: partLocks[idx],
        faceGroups: partGroups[idx] ?? null,
      })),
      errors: sortedErrors,
    }).bytes,
  );

  // Group parts by (repeated geometry+material, scale bounds, locked vertices, face groups).
  const repeats: Int32Array = listRepeatedParts(model);
  const groupKeyToIndex = new Map<string, number>();
  const partGroupIndex: Int32Array = new Int32Array(model.parts.length);
  const groupRepresentatives: number[] = [];
  for (let i: number = 0; i < model.parts.length; ++i) {
    const part: IAutoMovieModelPart = model.parts[i]!;
    const { maxScale, minScale } = partScaleRange(part);
    const key: string = digestSha256Bytes(
      encodePlainContent({
        rep: repeats[i],
        maxScale,
        minScale,
        locks: partLocks[i],
        groups: partGroups[i] ?? null,
      }).bytes,
    );
    let groupIdx: number | undefined = groupKeyToIndex.get(key);
    if (groupIdx === undefined) {
      groupIdx = groupRepresentatives.length;
      groupKeyToIndex.set(key, groupIdx);
      groupRepresentatives.push(i);
    }
    partGroupIndex[i] = groupIdx;
  }

  if (
    minUses >= 2 &&
    minUses < Infinity &&
    expectedUses >= minUses &&
    expectedUses < Infinity
  ) {
    // Profitable reuse count.
  } else {
    return {
      eligible: false,
      reason: "unprofitable",
      original: model,
      digest,
      bounds,
      originalTriangles: originalCost.triangles,
      originalBytes: originalCost.geometryBytes,
      uniquePartCount: groupRepresentatives.length,
      uniquePartsReduced: 0,
      tiers: [],
    };
  }

  const reducibleGroups: number[] = [];
  for (let g: number = 0; g < groupRepresentatives.length; ++g) {
    const part: IAutoMovieModelPart = model.parts[groupRepresentatives[g]!]!;
    const { maxScale, minScale } = partScaleRange(part);
    if (
      maxScale > 0 &&
      maxScale < Infinity &&
      minScale >= 0 &&
      minScale < Infinity &&
      isReducibleRigidMeshPart(part)
    ) {
      reducibleGroups.push(g);
    }
  }

  if (reducibleGroups.length === 0 || sortedErrors.length === 0) {
    return {
      eligible: false,
      reason: "no_reducible_parts",
      original: model,
      digest,
      bounds,
      originalTriangles: originalCost.triangles,
      originalBytes: originalCost.geometryBytes,
      uniquePartCount: groupRepresentatives.length,
      uniquePartsReduced: 0,
      tiers: [],
    };
  }

  const tiers: ICertifiedModelLodTier[] = [];
  let totalUniqueReduced: number = 0;

  for (const error of sortedErrors) {
    const reducedMeshByGroup = new Map<
      number,
      {
        readonly mesh: IAutoMovieMesh;
        readonly certificate: IReducedMeshCertificate;
      }
    >();

    for (const groupIdx of reducibleGroups) {
      const repIdx: number = groupRepresentatives[groupIdx]!;
      const part: IAutoMovieModelPart = model.parts[repIdx]!;
      if (part.geometry.type !== "mesh") continue;
      const mesh: IAutoMovieMesh = part.geometry.mesh;
      const indices = mesh.indices;
      if (!indices || indices.length < 3) continue;
      const { maxScale, minScale } = partScaleRange(part);
      // Scale error inversely by max part axis scale so world/model-space displacement stays bounded.
      const localError: number = error / maxScale;
      const baseLocks: readonly number[] = partLocks[repIdx]!;
      const seamLocks: number[] = collectUvSeamLocks(mesh, indices);
      const initialLocks: readonly number[] =
        seamLocks.length > 0
          ? snapshotSortedLocks([...baseLocks, ...seamLocks])
          : baseLocks;
      const faceGroups: readonly number[] | undefined = partGroups[repIdx];

      const initial = AutoMovieGeometryMeshReduction.reduceCertified({
        positions: mesh.positions,
        indices,
        error: localError,
        lockedVertices: initialLocks.length > 0 ? initialLocks : undefined,
        faceGroups,
        expectedUses,
        minUses,
      });
      ++totalUniqueReduced;
      if (!initial.reduced || !initial.certificate.certified) continue;
      if (initial.reduced.indices.length >= indices.length) continue;

      let reduced = initial.reduced;
      let certificate = initial.certificate;

      // Verify per-vertex color, normal, UV, moreUvs, and reliefWeight preservation on all removed vertices.
      let attrCheck = findAttributeViolatingVertices(
        mesh,
        reduced.vertices,
        reduced.indices,
        certificate.maxNormalAngleDegrees,
        localError,
      );
      if (attrCheck.violating.length > 0) {
        const mergedLocks: number[] = snapshotSortedLocks([
          ...initialLocks,
          ...attrCheck.violating,
        ]);
        const retry = AutoMovieGeometryMeshReduction.reduceCertified({
          positions: mesh.positions,
          indices,
          error: localError,
          lockedVertices: mergedLocks,
          faceGroups,
          expectedUses,
          minUses,
        });
        if (
          !retry.reduced ||
          !retry.certificate.certified ||
          retry.reduced.indices.length >= indices.length
        )
          continue;
        attrCheck = findAttributeViolatingVertices(
          mesh,
          retry.reduced.vertices,
          retry.reduced.indices,
          retry.certificate.maxNormalAngleDegrees,
          localError,
        );
        if (attrCheck.violating.length > 0) continue;
        reduced = retry.reduced;
        certificate = retry.certificate;
      }

      const compacted: IAutoMovieMesh = compactMeshAttributes(
        mesh,
        reduced.vertices,
        reduced.indices,
      );
      const localNormalDeg: number = Math.max(
        certificate.maxNormalAngleDegrees,
        attrCheck.maxVertexNormalAngleDegrees,
      );
      const worldNormalDeg: number = scaleNormalAngleDegrees(
        localNormalDeg,
        minScale,
        maxScale,
      );
      const scaledCertificate: IReducedMeshCertificate = {
        ...certificate,
        requestedError: error,
        forwardError:
          maxScale === 1
            ? certificate.forwardError
            : certificate.forwardError * maxScale * OUTWARD_SCALE,
        reverseError:
          maxScale === 1
            ? certificate.reverseError
            : certificate.reverseError * maxScale * OUTWARD_SCALE,
        twoSidedError:
          maxScale === 1
            ? certificate.twoSidedError
            : certificate.twoSidedError * maxScale * OUTWARD_SCALE,
        maxNormalAngleDegrees: worldNormalDeg,
      };
      reducedMeshByGroup.set(groupIdx, {
        mesh: compacted,
        certificate: scaledCertificate,
      });
    }

    if (reducedMeshByGroup.size === 0) continue;

    let forwardError: number = 0;
    let reverseError: number = 0;
    let twoSidedError: number = 0;
    let maxNormalAngleDegrees: number = 0;
    let lockedVertexCount: number = 0;
    let subdivisions: number = 0;
    let reducedPartCount: number = 0;
    const countedGroups = new Set<number>();

    const tierParts: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart, idx: number): IAutoMovieModelPart => {
        const groupIdx: number = partGroupIndex[idx]!;
        const entry = reducedMeshByGroup.get(groupIdx);
        if (!entry) return part;
        ++reducedPartCount;
        if (!countedGroups.has(groupIdx)) {
          countedGroups.add(groupIdx);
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

    // Include full tier geometry alongside source digest so any geometry/attribute change invalidates.
    const tierDigest: string = digestSha256Bytes(
      encodePlainContent({
        digest,
        error,
        parts: tierParts.map((part) => part.geometry),
      }).bytes,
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
    uniquePartCount: groupRepresentatives.length,
    uniquePartsReduced: totalUniqueReduced,
    tiers,
  };
}

function collectUvSeamLocks(
  mesh: IAutoMovieMesh,
  indices: ArrayLike<number>,
): number[] {
  const layers: ArrayLike<number>[] = [];
  if (mesh.uvs) layers.push(mesh.uvs);
  if (mesh.moreUvs) for (const layer of mesh.moreUvs) layers.push(layer);
  if (layers.length === 0) return [];
  const locked = new Set<number>();
  const triCount: number = Math.floor(indices.length / 3);
  for (const uvs of layers) {
    for (let t: number = 0; t < triCount; ++t) {
      const a: number = indices[3 * t]!;
      const b: number = indices[3 * t + 1]!;
      const c: number = indices[3 * t + 2]!;
      const edges: readonly (readonly [number, number])[] = [
        [a, b],
        [b, c],
        [c, a],
      ];
      for (let e: number = 0; e < 3; ++e) {
        const [p, q] = edges[e]!;
        if (
          Math.abs(uvs[2 * p]! - uvs[2 * q]!) > 0.5 ||
          Math.abs(uvs[2 * p + 1]! - uvs[2 * q + 1]!) > 0.5
        ) {
          locked.add(p);
          locked.add(q);
        }
      }
    }
  }
  return [...locked];
}

function snapshotSortedLocks(locks: Iterable<number>): number[] {
  const unique = new Set<number>();
  for (const v of locks) {
    if (Number.isInteger(v) && v >= 0) unique.add(v);
  }
  return [...unique].sort((a: number, b: number): number => a - b);
}

function isReducibleRigidMeshPart(part: IAutoMovieModelPart): boolean {
  if (part.geometry.type !== "mesh") return false;
  const { mesh } = part.geometry;
  if (mesh.skin !== null) return false;
  if (mesh.targets && mesh.targets.length > 0) return false;
  if (!mesh.indices || mesh.indices.length < 12) return false;
  return true;
}

function partScaleRange(
  part: IAutoMovieModelPart,
): { readonly minScale: number; readonly maxScale: number } {
  const s = part.transform?.scale;
  if (!s) return { minScale: 1, maxScale: 1 };
  const ax: number = Math.abs(s.x);
  const ay: number = Math.abs(s.y);
  const az: number = Math.abs(s.z);
  return {
    minScale: Math.min(ax, ay, az),
    maxScale: Math.max(ax, ay, az),
  };
}

function scaleNormalAngleDegrees(
  localDeg: number,
  minScale: number,
  maxScale: number,
): number {
  if (localDeg <= 0) return 0;
  if (minScale <= 0) return 180;
  if (minScale === maxScale) return localDeg;
  if (localDeg >= 90) return 180;
  const ratio: number = maxScale / minScale;
  return Math.min(
    180,
    atanBinary64(ratio * tanBinary64(localDeg * DEG2RAD)) * RAD2DEG * OUTWARD_SCALE,
  );
}

function compactMeshAttributes(
  mesh: IAutoMovieMesh,
  vertices: readonly number[],
  indices: readonly number[],
): IAutoMovieMesh {
  const count: number = vertices.length;
  const srcVertexCount: number = Math.floor(mesh.positions.length / 3);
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
  let moreUvs: Float32Array[] | undefined;
  if (mesh.moreUvs && mesh.moreUvs.length > 0) {
    moreUvs = mesh.moreUvs.map((layer) => {
      const out: Float32Array = new Float32Array(2 * count);
      for (let i: number = 0; i < count; ++i) {
        const src: number = 2 * vertices[i]!;
        const dst: number = 2 * i;
        out[dst] = layer[src]!;
        out[dst + 1] = layer[src + 1]!;
      }
      return out;
    });
  }
  let colors: Float32Array | undefined;
  if (mesh.colors) {
    const stride: number = Math.round(mesh.colors.length / srcVertexCount);
    colors = new Float32Array(stride * count);
    for (let i: number = 0; i < count; ++i) {
      const src: number = stride * vertices[i]!;
      const dst: number = stride * i;
      for (let k: number = 0; k < stride; ++k) colors[dst + k] = mesh.colors[src + k]!;
    }
  }
  let reliefWeights: Float32Array | undefined;
  if (mesh.reliefWeights) {
    const stride: number = Math.round(mesh.reliefWeights.length / srcVertexCount);
    reliefWeights = new Float32Array(stride * count);
    for (let i: number = 0; i < count; ++i) {
      const src: number = stride * vertices[i]!;
      const dst: number = stride * i;
      for (let k: number = 0; k < stride; ++k)
        reliefWeights[dst + k] = mesh.reliefWeights[src + k]!;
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
    ...(moreUvs !== undefined && { moreUvs }),
    ...(colors !== undefined && { colors }),
    ...(reliefWeights !== undefined && { reliefWeights }),
  };
}
