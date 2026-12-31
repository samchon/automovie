import type {
  IAutoMovieGeometry,
  IAutoMovieMaterial,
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
import type { IKnownPart } from "../plain-content/IKnownPart";
import { encodePlainContent } from "../plain-content/encodePlainContent";
import { prepareRenderModelInventory } from "../render-inventory/prepareRenderModelInventory";
import type { IAttributeSurface } from "./IAttributeSurface";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import type { ICertifiedModelLodRequest } from "./ICertifiedModelLodRequest";
import type { ICertifiedModelLodTier } from "./ICertifiedModelLodTier";
import { findAttributeViolatingVertices } from "./findAttributeViolatingVertices";
import { listImageTurns } from "./listImageTurns";
import { prepareAttributeSurface } from "./prepareAttributeSurface";

/**
 * Candidates tried for one group at one threshold. Each one locks the vertices whose
 * attributes the candidate before it lost. The limit bounds work alone: a group that
 * still loses an attribute keeps its finer or full geometry.
 */
const ATTEMPTS: number = 4;

interface IRepresentative {
  readonly index: number;
  readonly maxScale: number;
  readonly minScale: number;
}

interface IPreparedGroup extends IRepresentative {
  readonly groupIdx: number;
  readonly mesh: IAutoMovieMesh;
  readonly source: IAttributeSurface;
  readonly imageTurns: ReadonlyMap<number, number>;
  readonly indexCount: number;
  readonly reducer: AutoMovieGeometryMeshReduction.IPrepared;
}

/** The coarsest geometry certified so far for one group. */
interface IReducedGroup {
  readonly geometry: IAutoMovieGeometry;
  readonly indexCount: number;
  readonly certificate: IReducedMeshCertificate;
}

/**
 * Prepare camera-independent certified LOD variants for a model (#8763).
 *
 * - Reduces nothing when `expectedUses < minUses`. Such a model stays full, and only its
 *   cost, bounds and digest are measured, because the result reports them.
 * - Snapshots per-part iterable locks and face groups once up front across all tiers.
 * - Separates repeated parts whenever scale, locked vertices, or face groups differ,
 *   while sharing one reduction/certification per compatible group.
 * - Bounds the color, normal and reliefWeight over the whole surface, and every coordinate
 *   set that the material of the part reads an image by. A set that no image reads is
 *   compared at removed vertices alone. Vertices whose loss breaks a limit are locked.
 *   A caller that gives the part another material has to prepare it again.
 * - Keeps the geometry of a finer tier for a group that cannot be reduced further at a
 *   coarser threshold, so no tier has more triangles than a finer one. A threshold that
 *   reduces no group further adds no tier.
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

  // A part without a declared material is drawn without an image.
  const turnsByMaterial: Map<string, ReadonlyMap<number, number>> = new Map(
    model.materials.map(
      (material: IAutoMovieMaterial): [string, ReadonlyMap<number, number>] => [
        material.id,
        listImageTurns(material),
      ],
    ),
  );
  function imageTurnsOf(part: IAutoMovieModelPart): ReadonlyMap<number, number> {
    return (part.material === null ? undefined : turnsByMaterial.get(part.material)) ?? new Map();
  }

  // Digests of the large arrays that this request has read. The source digest, the
  // group keys and every tier name an array by its digest and hash its bytes once.
  const known: Map<object, IKnownPart> = new Map();
  function digestOf(value: object): string {
    const { bytes, parts } = encodePlainContent(value, undefined, known);
    for (const { item, digest: name } of parts)
      if (name !== null) known.set(item, { digest: name });
    return digestSha256Bytes(bytes);
  }

  // A repeated part has the content of its representative, whose arrays stand for both.
  const sources: readonly IAutoMovieGeometry[] = model.parts.map(
    (_part: IAutoMovieModelPart, i: number): IAutoMovieGeometry =>
      model.parts[repeats[i]!]!.geometry,
  );
  const digest: string = digestOf({
    id: model.id,
    parts: model.parts.map((part, idx) => ({
      id: part.id,
      material: part.material,
      attachedBone: part.attachedBone,
      transform: part.transform,
      geometry: sources[idx],
      lockedVertices: partLocks[idx],
      faceGroups: partGroups[idx] ?? null,
      imageTurns: [...imageTurnsOf(part)],
    })),
    errors: sortedErrors,
  });

  // Group parts by (repeated geometry+material, scale bounds, locked vertices, face groups).
  const groupKeyToIndex = new Map<string, number>();
  const partGroupIndex: Int32Array = new Int32Array(model.parts.length);
  const groupRepresentatives: IRepresentative[] = [];
  for (let i: number = 0; i < model.parts.length; ++i) {
    const { maxScale, minScale } = partScaleRange(model.parts[i]!);
    const key: string = digestOf({
      rep: repeats[i],
      maxScale,
      minScale,
      locks: partLocks[i],
      groups: partGroups[i] ?? null,
    });
    let groupIdx: number | undefined = groupKeyToIndex.get(key);
    if (groupIdx === undefined) {
      groupIdx = groupRepresentatives.length;
      groupKeyToIndex.set(key, groupIdx);
      groupRepresentatives.push({ index: i, maxScale, minScale });
    }
    partGroupIndex[i] = groupIdx;
  }

  const tiers: ICertifiedModelLodTier[] = [];
  let attempted: number = 0;
  function answer(reason: ICertifiedModelLod["reason"]): ICertifiedModelLod {
    return {
      eligible: reason === "certified",
      reason,
      original: model,
      digest,
      bounds,
      originalTriangles: originalCost.triangles,
      originalBytes: originalCost.geometryBytes,
      uniquePartCount: groupRepresentatives.length,
      uniquePartsReduced: attempted,
      tiers,
    };
  }

  const reusable: boolean = minUses >= 2 && expectedUses >= minUses;
  if (!reusable) return answer("unprofitable");

  const reducibleGroups: IPreparedGroup[] = [];
  for (let g: number = 0; sortedErrors.length > 0 && g < groupRepresentatives.length; ++g) {
    const rep: IRepresentative = groupRepresentatives[g]!;
    const part: IAutoMovieModelPart = model.parts[rep.index]!;
    const { geometry } = part;
    // A singular normal transform cannot certify a shading bound.
    if (rep.minScale === 0 || rep.maxScale === Infinity || geometry.type !== "mesh")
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
      source: prepareAttributeSurface(mesh.positions, indices),
      imageTurns: imageTurnsOf(part),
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
  if (reducibleGroups.length === 0) return answer("no_reducible_parts");

  // Thresholds ascend, so an entry that met a finer one also meets those that follow.
  const reducedByGroup = new Map<number, IReducedGroup>();
  for (const error of sortedErrors) {
    let changed: boolean = false;
    for (const group of reducibleGroups) {
      const { groupIdx, maxScale } = group;
      const localError: number = maxScale === 1 ? error : roundMotionKeyFraction(
        divideMotionKeyFractions(toMotionKeyFraction(error), toMotionKeyFraction(maxScale)),
        -1,
      );
      if (localError === 0) continue;
      ++attempted;
      const next: IReducedGroup | null = reduceGroup(
        group,
        error,
        localError,
        reducedByGroup.get(groupIdx)?.indexCount ?? group.indexCount,
      );
      if (next === null) continue;
      reducedByGroup.set(groupIdx, next);
      changed = true;
    }
    if (!changed) continue;

    let reducedPartCount: number = 0;
    const tierParts: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart, idx: number): IAutoMovieModelPart => {
        const entry = reducedByGroup.get(partGroupIndex[idx]!);
        if (entry === undefined) return part;
        ++reducedPartCount;
        return { ...part, geometry: entry.geometry };
      },
    );
    const tierModel: IAutoMovieModel = { ...model, parts: tierParts };
    // A reduced geometry has fewer triangles and no more vertices than the one it replaces,
    // so its buffer is smaller. The bytes of the model can still grow, because parts that
    // shared one buffer need two where only one of them is reduced.
    const tierCost = inventory.measureTier(tierModel);

    let forwardError: number = 0;
    let reverseError: number = 0;
    let twoSidedError: number = 0;
    let maxNormalAngleDegrees: number = 0;
    let lockedVertexCount: number = 0;
    let subdivisions: number = 0;
    for (const { certificate: own } of reducedByGroup.values()) {
      forwardError = Math.max(forwardError, own.forwardError);
      reverseError = Math.max(reverseError, own.reverseError);
      twoSidedError = Math.max(twoSidedError, own.twoSidedError);
      maxNormalAngleDegrees = Math.max(maxNormalAngleDegrees, own.maxNormalAngleDegrees);
      lockedVertexCount += own.lockedVertexCount;
      subdivisions += own.subdivisions;
    }

    // The source digest covers everything but the reduced geometry of this tier.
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
      digest: digestOf({
        digest,
        error,
        parts: sources.map(
          (source: IAutoMovieGeometry, idx: number): IAutoMovieGeometry =>
            reducedByGroup.get(partGroupIndex[idx]!)?.geometry ?? source,
        ),
      }),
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

  return answer(tiers.length > 0 ? "certified" : "no_certified_tiers");
}

/**
 * Reduce one group below a number of indices with every attribute preserved, or give
 * null when no candidate does so.
 */
function reduceGroup(
  { mesh, source, imageTurns, minScale, maxScale, reducer }: IPreparedGroup,
  error: number,
  localError: number,
  most: number,
): IReducedGroup | null {
  const lost: Set<number> = new Set();
  for (let attempt: number = 0; attempt < ATTEMPTS; ++attempt) {
    const { reduced, certificate } = reducer.reduceCertified(
      localError,
      lost.size > 0 ? lost : undefined,
    );
    if (reduced === null || reduced.indices.length >= most) return null;
    const { certified, violating, maxNormalAngleDegrees } = findAttributeViolatingVertices(
      mesh,
      source,
      reduced.vertices,
      reduced.indices,
      certificate.maxNormalAngleDegrees,
      localError,
      imageTurns,
    );
    if (!certified) {
      const locked: number = lost.size;
      for (const vertex of violating) lost.add(vertex);
      // The same locks give the same candidate again.
      if (lost.size === locked) return null;
      continue;
    }

    const forwardError: number = scaledUpper(certificate.forwardError, maxScale);
    const reverseError: number = scaledUpper(certificate.reverseError, maxScale);
    const twoSidedError: number = Math.max(
      forwardError, reverseError, scaledUpper(certificate.twoSidedError, maxScale),
    );
    if (twoSidedError > error) return null;
    return {
      geometry: {
        type: "mesh",
        mesh: compactMeshAttributes(mesh, reduced.vertices, reduced.indices),
      },
      indexCount: reduced.indices.length,
      certificate: {
        ...certificate,
        requestedError: error,
        forwardError,
        reverseError,
        twoSidedError,
        maxNormalAngleDegrees: scaleNormalAngleDegrees(
          Math.max(certificate.maxNormalAngleDegrees, maxNormalAngleDegrees),
          minScale,
          maxScale,
        ),
      },
    };
  }
  return null;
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
  // by at most its condition number. Bound the entire arc, even past 90 degrees.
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
