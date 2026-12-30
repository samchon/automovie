import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import {
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IReducedMeshCertificate } from "../mesh-reduction/IReducedMeshCertificate";
import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import { prepareRenderModelInventory } from "../render-inventory/measureRenderModel";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import type { ICertifiedModelLodRequest } from "./ICertifiedModelLodRequest";
import type { ICertifiedModelLodTier } from "./ICertifiedModelLodTier";
import { findAttributeViolatingVertices } from "./findAttributeViolatingVertices";

interface IRepresentative {
  readonly index: number;
  readonly maxScale: number;
  readonly minScale: number;
}

interface IPreparedGroup extends IRepresentative {
  readonly groupIdx: number;
  readonly mesh: IAutoMovieMesh;
  readonly indexCount: number;
  readonly reducer: AutoMovieGeometryMeshReduction.IPrepared;
}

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
  const inventory = prepareRenderModelInventory(model);
  const { cost: originalCost, bounds, repeats } = inventory;
  const sortedErrors: number[] = [...new Set(errors)]
    .filter((e: number): boolean => e > 0 && e < Infinity)
    .sort((a: number, b: number): number => a - b);

  // A one-shot iterable may belong to more than one part.
  const locks = new Map<Iterable<number>, readonly number[]>();
  const groups = new Map<ArrayLike<number>, readonly number[]>();
  const partLocks: (readonly number[])[] = [];
  const partGroups: (readonly number[] | undefined)[] = [];
  for (const { id } of model.parts) {
    const rawLocks = lockedVerticesByPart && Object.hasOwn(lockedVerticesByPart, id)
      ? lockedVerticesByPart[id] : undefined;
    const rawGroups = faceGroupsByPart && Object.hasOwn(faceGroupsByPart, id)
      ? faceGroupsByPart[id] : undefined;
    if (rawLocks !== undefined && !locks.has(rawLocks))
      locks.set(rawLocks, snapshotSortedLocks(rawLocks));
    if (rawGroups !== undefined && !groups.has(rawGroups))
      groups.set(rawGroups, Array.from(rawGroups));
    partLocks.push(rawLocks === undefined ? [] : locks.get(rawLocks)!);
    partGroups.push(rawGroups === undefined ? undefined : groups.get(rawGroups));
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
  const groupKeyToIndex = new Map<string, number>();
  const partGroupIndex: Int32Array = new Int32Array(model.parts.length);
  const groupRepresentatives: IRepresentative[] = [];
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
      groupRepresentatives.push({ index: i, maxScale, minScale });
    }
    partGroupIndex[i] = groupIdx;
  }

  if (!(minUses >= 2 && expectedUses >= minUses && expectedUses < Infinity)) {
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

  const reducibleGroups: IPreparedGroup[] = [];
  for (let g: number = 0; sortedErrors.length > 0 && g < groupRepresentatives.length; ++g) {
    const rep: IRepresentative = groupRepresentatives[g]!;
    const { geometry } = model.parts[rep.index]!;
    // A singular normal transform cannot certify a shading bound.
    if (!(rep.minScale > 0 && rep.maxScale < Infinity) || geometry.type !== "mesh")
      continue;
    const { mesh } = geometry;
    const { indices } = mesh;
    if (mesh.skin !== null || mesh.targets?.length || !indices || indices.length < 12)
      continue;
    const baseLocks: readonly number[] = partLocks[rep.index]!;
    const seams: number[] = collectUvSeamLocks(mesh, indices);
    reducibleGroups.push({
      ...rep,
      groupIdx: g,
      mesh,
      indexCount: indices.length,
      reducer: AutoMovieGeometryMeshReduction.prepare({
        positions: mesh.positions,
        indices,
        lockedVertices: seams.length ? [...baseLocks, ...seams] : baseLocks,
        faceGroups: partGroups[rep.index],
        expectedUses,
        minUses,
      }),
    });
  }

  if (reducibleGroups.length === 0) {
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

    for (const group of reducibleGroups) {
      const { groupIdx, mesh, indexCount, minScale, maxScale, reducer } = group;
      const localError: number = maxScale === 1 ? error : roundMotionKeyFraction(
        divideMotionKeyFractions(toMotionKeyFraction(error), toMotionKeyFraction(maxScale)),
        -1,
      );
      if (localError === 0) continue;
      const initial = reducer.reduceCertified(localError);
      ++totalUniqueReduced;
      if (!initial.reduced || !initial.certificate.certified) continue;
      if (initial.reduced.indices.length >= indexCount) continue;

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
        const retry = reducer.reduceCertified(localError, attrCheck.violating);
        if (
          !retry.reduced ||
          !retry.certificate.certified ||
          retry.reduced.indices.length >= indexCount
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

      const forwardError: number = scaledUpper(certificate.forwardError, maxScale);
      const reverseError: number = scaledUpper(certificate.reverseError, maxScale);
      const twoSidedError: number = Math.max(
        forwardError, reverseError, scaledUpper(certificate.twoSidedError, maxScale),
      );
      if (!(twoSidedError <= error)) continue;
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
        forwardError,
        reverseError,
        twoSidedError,
        maxNormalAngleDegrees: worldNormalDeg,
      };
      reducedMeshByGroup.set(groupIdx, {
        mesh: compactMeshAttributes(mesh, reduced.vertices, reduced.indices),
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
    const tierCost = inventory.measureTier(tierModel);
    if (
      tierCost.triangles >= originalCost.triangles ||
      tierCost.geometryBytes >= originalCost.geometryBytes
    ) continue;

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

function scaledUpper(value: number, scale: number): number {
  if (scale === 1 || value === 0) return value;
  return roundMotionKeyFraction(
    multiplyMotionKeyFractions(toMotionKeyFraction(value), toMotionKeyFraction(scale)),
    1,
  );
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
  if (localDeg === 0 || minScale === maxScale) return localDeg;
  // Normalizing the inverse-transpose map stretches any spherical arc
  // by at most its condition number. Bound the entire arc, even past 90°.
  return Math.min(180, roundMotionKeyFraction(
    divideMotionKeyFractions(
      multiplyMotionKeyFractions(toMotionKeyFraction(localDeg), toMotionKeyFraction(maxScale)),
      toMotionKeyFraction(minScale),
    ),
    1,
  ));
}

function compactMeshAttributes(
  mesh: IAutoMovieMesh,
  vertices: readonly number[],
  indices: readonly number[],
): IAutoMovieMesh {
  const count: number = vertices.length;
  // The certificate refers to the original vertex coordinates. Narrowing
  // a plain stream to float32 here would move even locked vertices.
  function compact(stream: IAutoMovieMesh["positions"], stride: number): IAutoMovieMesh["positions"] {
    const out = Array.isArray(stream)
      ? new Array<number>(count * stride)
      : new Float32Array(count * stride);
    for (let i: number = 0; i < count; ++i) {
      const src: number = stride * vertices[i]!;
      for (let k: number = 0; k < stride; ++k)
        out[stride * i + k] = stream[src + k]!;
    }
    return out;
  }
  return {
    positions: compact(mesh.positions, 3),
    normals: mesh.normals && compact(mesh.normals, 3),
    uvs: mesh.uvs && compact(mesh.uvs, 2),
    indices: count <= 65535 ? new Uint16Array(indices) : new Uint32Array(indices),
    skin: null,
    ...(mesh.moreUvs && { moreUvs: mesh.moreUvs.map((layer) => compact(layer, 2)) }),
    ...(mesh.colors && { colors: compact(mesh.colors, 3) }),
    ...(mesh.reliefWeights && { reliefWeights: compact(mesh.reliefWeights, 1) }),
  };
}
