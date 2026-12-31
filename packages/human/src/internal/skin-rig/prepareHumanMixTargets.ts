import {
  AutoMovieGeometrySkinning,
  AutoMovieGeometryRigPoseOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { prepareHumanFoldActivity } from "../body-correctives/prepareHumanFoldActivity";
import { HUMAN_FACE_BASE_CHANNELS } from "../face-channels/HUMAN_FACE_BASE_CHANNELS";
import type { IHumanMixTargetInput } from "./IHumanMixTargetInput";
import type { IHumanPlacedRig } from "./IHumanPlacedRig";
import type { IHumanSkinOpening } from "./IHumanSkinOpening";
import { leastHumanShift } from "./leastHumanShift";
import { nameHumanAcross } from "./nameHumanAcross";
import { nameHumanMixture } from "./nameHumanMixture";
import { prepareHumanSkinOpening } from "./prepareHumanSkinOpening";
import { prepareHumanSkinTurnBack } from "./prepareHumanSkinTurnBack";
import { reflectHumanShape } from "./reflectHumanShape";
import { weighHumanExpression } from "./weighHumanExpression";

/**
 * Open the skin that two expressions fold over together, for every pair of a
 * face's expressions.
 *
 * Targets add up, so two expressions that press the same skin can turn it over
 * although neither does alone. Take every expression at its whole weight, pose
 * the skin under each pair and shift the turned skin until it is open
 * (`prepareHumanSkinOpening`). The shift is a combination shape: the product of
 * the weights drives it, so no expression alone changes. An expression with a
 * left and a right half mixes as each half and as the two together, since a
 * smile and a press of both sides fold more than any two halves. Two ways of one
 * jaw are no pair.
 *
 * The sum of two poses tells which pairs need a look, and only those are posed
 * with the pairs that raise a target neither raises alone. On a mirror-symmetric
 * face triangulation, uncoupled opposite-side pairs reuse the reflected solution
 * (including absence) when neither side activates a joint combination target.
 * A corrective that leaves more than half of the turned skin is not worth its
 * place. A pair counts from the area on that a square of ten times the accuracy has.
 *
 * @reference J. P. Lewis, K. Anjyo, T. Rhee, M. Zhang, F. Pighin and Z. Deng,
 *   Practice and Theory of Blendshape Facial Models, Eurographics 2014 STAR,
 *   doi:10.2312/egst.20141042: combination shapes driven by a product.
 * @param input The finished skin with its targets and the way it is posed.
 * @returns The correctives alone.
 */
export function prepareHumanMixTargets(
  input: IHumanMixTargetInput,
): IAutoMovieMeshMorphTarget[] {
  const { mesh, rig: { poser, rest: restBones, place: placeRig }, shape }: IHumanMixTargetInput = input;
  const leastShift: number = leastHumanShift(input.accuracy);
  const leastShiftSq: number = leastShift * leastShift;
  const side: number = 10 * input.accuracy;
  const leastTurned: number = side * side;
  const targets: IAutoMovieMeshMorphTarget[] = [...(mesh.targets ?? [])];
  const channels: ReadonlySet<string> = new Set([
    ...targets.filter(({ weight }: IAutoMovieMeshMorphTarget): boolean => !weight)
      .map(({ name }) => name),
    ...input.channels,
  ]);
  const expressions: string[] = [...channels].filter((name: string): boolean =>
    HUMAN_FACE_BASE_CHANNELS.has(name),
  );
  // The pair solver never combines two directions of the same jaw.
  if (expressions.length < 2 || expressions.every((name) => name.startsWith(JAW))) return [];
  expressions.sort((a: string, b: string): number =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  const rest: ArrayLike<number> = mesh.positions;
  const vertexCount: number = rest.length / 3;
  const restF32: Float32Array = input.restPositions ?? Float32Array.from(rest);
  const offsets: Int32Array = new Int32Array(vertexCount).fill(-1);
  const opening: IHumanSkinOpening = prepareHumanSkinOpening({
    positions: rest,
    indices: mesh.indices!,
    seen: input.seen,
    held: input.held,
    packed: { offsets, rest: restF32 },
  });
  const turnBack: ReturnType<typeof prepareHumanSkinTurnBack> = prepareHumanSkinTurnBack(
    mesh,
    restBones,
    input.onMiss,
  );
  // An expression moves the face alone, so only its vertices are posed.
  const face: Int32Array = Int32Array.from(opening.surround(input.vertices));
  for (let i: number = 0; i < face.length; ++i) offsets[face[i]!] = 3 * i;
  const hasActiveFold = prepareHumanFoldActivity(mesh.skin?.correctives, restBones);
  // Lazily build fold offsets only if a facial pose actually bends a corrective fold
  // past onset, avoiding a full-body fold graph build when all folds stay at rest.
  let corrected: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined;
  // Cache corrective bone offsets by numeric hash + exact Float64Array match
  // (never converting skeleton frames to decimal strings).
  const frameWords: Int32Array = new Int32Array(2);
  const frameFloat: Float64Array = new Float64Array(frameWords.buffer);
  const offsetBuckets: Map<number, IOffsets[]> = new Map();
  let active: IOffsets | undefined;
  let activeOffsets: Float64Array | undefined;
  let restored: Float64Array | undefined;
  function readOffset(frames: Float64Array, bones: IHumanPlacedRig["bones"]): Float64Array | undefined {
    if (mesh.skin?.correctives === undefined) return undefined;
    if (corrected === undefined) {
      if (!hasActiveFold(bones)) return undefined;
      corrected = AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, restBones);
    }
    const hash: number = hashFrames(frames, frameWords, frameFloat);
    let bucket = offsetBuckets.get(hash);
    if (bucket !== undefined) {
      for (let i: number = 0; i < bucket.length; ++i) {
        const entry = bucket[i]!;
        if (!sameFrames(entry.frames, frames)) continue;
        if (active === entry) return activeOffsets;
        restored ??= new Float64Array(rest.length);
        for (let j: number = 0; j < face.length; ++j) {
          const o: number = 3 * face[j]!;
          restored[o] = entry.data[3 * j]!;
          restored[o + 1] = entry.data[3 * j + 1]!;
          restored[o + 2] = entry.data[3 * j + 2]!;
        }
        active = entry;
        activeOffsets = restored;
        return restored;
      }
    } else {
      bucket = [];
      offsetBuckets.set(hash, bucket);
    }
    activeOffsets = corrected(bones);
    const data: Float64Array = new Float64Array(3 * face.length);
    for (let j: number = 0; j < face.length; ++j) {
      const o: number = 3 * face[j]!;
      data[3 * j] = activeOffsets[o]!;
      data[3 * j + 1] = activeOffsets[o + 1]!;
      data[3 * j + 2] = activeOffsets[o + 2]!;
    }
    active = { frames: frames.slice(), data };
    bucket.push(active);
    return activeOffsets;
  }
  // Reusable scratch buffers: only `face` (and local `moved`) vertices change per pose.
  const poseScratch: Float64Array = Float64Array.from(rest);
  const subsetStamp: Uint32Array = new Uint32Array(vertexCount);
  let subsetTick: number = 0;
  let saved: Float64Array = new Float64Array(0);
  const storedScratch: Float64Array = new Float64Array(rest.length);
  const rowOf: Int32Array = new Int32Array(vertexCount);
  const rowStamp: Uint32Array = new Uint32Array(vertexCount);
  let currentRowStamp: number = 0;
  function bonesAtRest(bones: IHumanPlacedRig["bones"]): boolean {
    if (bones === restBones) return true;
    if (bones.length !== restBones.length) return false;
    for (let i: number = 0; i < bones.length; ++i) {
      const a = bones[i]!;
      const b = restBones[i]!;
      if (
        a.worldPosition.x !== b.worldPosition.x ||
        a.worldPosition.y !== b.worldPosition.y ||
        a.worldPosition.z !== b.worldPosition.z ||
        a.worldRotation.x !== b.worldRotation.x ||
        a.worldRotation.y !== b.worldRotation.y ||
        a.worldRotation.z !== b.worldRotation.z ||
        a.worldRotation.w !== b.worldRotation.w
      )
        return false;
    }
    return true;
  }
  type Read = (
    names: readonly string[],
    posed?: IHumanPlacedRig,
    subset?: Int32Array,
  ) => IPose;
  type PrepareEval = {
    readonly pose: Read;
    readonly resolve: (
      names: readonly string[],
      known?: IHumanPlacedRig,
    ) => { readonly placed: IHumanPlacedRig; readonly morphs: readonly number[] };
    readonly skinSubset: (
      placed: IHumanPlacedRig,
      morphs: readonly number[],
      subset: Int32Array,
    ) => Float64Array;
  };
  let evaluator: PrepareEval | undefined;
  let weigh: ReturnType<typeof AutoMovieGeometryRigPoseOperations.prepareShapeWeights>;

  function evalState(): PrepareEval {
    evaluator ??= prepare();
    return evaluator;
  }

  /** The posing of the skin under every target there is so far. */
  function prepare(): PrepareEval {
    const bareSkin = mesh.skin === null
      ? null
      : { ...mesh.skin, correctives: undefined };
    const place: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...mesh, skin: bareSkin, targets },
        restBones,
      );
    weigh = AutoMovieGeometryRigPoseOperations.prepareShapeWeights(targets, poser);
    const resolve = (
      names: readonly string[],
      known?: IHumanPlacedRig,
    ): { readonly placed: IHumanPlacedRig; readonly morphs: readonly number[] } => {
      const placed: IHumanPlacedRig = known ?? placeRig(
        names.map((of: string) => ({ coordinate: { of }, value: 1 })),
      );
      return { placed, morphs: weigh(placed.posed) };
    };
    const skinSubset = (
      placed: IHumanPlacedRig,
      morphs: readonly number[],
      subset: Int32Array,
    ): Float64Array => {
      const { posed, bones }: IHumanPlacedRig = placed;
      if (
        corrected === undefined &&
        bonesAtRest(bones) &&
        !hasActiveFold(bones)
      ) {
        if (subsetTick === 0xffffffff) {
          subsetStamp.fill(0);
          subsetTick = 0;
        }
        ++subsetTick;
        for (let i: number = 0; i < subset.length; ++i) {
          const v: number = subset[i]!;
          subsetStamp[v] = subsetTick;
          const o: number = 3 * v;
          poseScratch[o] = rest[o]!;
          poseScratch[o + 1] = rest[o + 1]!;
          poseScratch[o + 2] = rest[o + 2]!;
        }
        for (let t: number = 0; t < targets.length; ++t) {
          const w: number = morphs[t] ?? 0;
          if (w === 0) continue;
          const target: IAutoMovieMeshMorphTarget = targets[t]!;
          const tPos = target.positions;
          const tIdx = target.indices;
          if (tIdx !== null && tIdx !== undefined) {
            for (let row: number = 0; row < tIdx.length; ++row) {
              const v: number = tIdx[row]!;
              if (subsetStamp[v] !== subsetTick) continue;
              const o: number = 3 * v;
              const rOff: number = 3 * row;
              poseScratch[o] = poseScratch[o]! + w * tPos[rOff]!;
              poseScratch[o + 1] = poseScratch[o + 1]! + w * tPos[rOff + 1]!;
              poseScratch[o + 2] = poseScratch[o + 2]! + w * tPos[rOff + 2]!;
            }
          } else {
            for (let i: number = 0; i < subset.length; ++i) {
              const o: number = 3 * subset[i]!;
              poseScratch[o] = poseScratch[o]! + w * tPos[o]!;
              poseScratch[o + 1] = poseScratch[o + 1]! + w * tPos[o + 1]!;
              poseScratch[o + 2] = poseScratch[o + 2]! + w * tPos[o + 2]!;
            }
          }
        }
        return poseScratch;
      }
      return place(
        bones,
        poseScratch,
        morphs,
        subset,
        readOffset(posed.frames, bones),
      );
    };
    return {
      resolve,
      skinSubset,
      pose: (
        names: readonly string[],
        known?: IHumanPlacedRig,
        subset: Int32Array = face,
      ): IPose => {
        const { placed, morphs } = resolve(names, known);
        const skin: Float64Array = skinSubset(placed, morphs, subset);
        return { skin, placed, morphs };
      },
    };
  }

  const free = independentChannels(poser.rig);
  const observeSubStage = input.onSubStage;
  let totalPairs: number = 0;
  let mirroredReused: number = 0;
  let solvedCalls: number = 0;
  let shapedCalls: number = 0;
  const tStart: number = observeSubStage === undefined ? 0 : performance.now();
  // Pre-pack rest face coordinates and reusable sparse delta scratch so
  // expressions that leave all bones at rest skip full-face dual-quaternion
  // skinning and touch only active target rows.
  const restFaceF32: Float32Array = new Float32Array(3 * face.length);
  for (let i: number = 0; i < face.length; ++i) {
    const o: number = 3 * face[i]!;
    const j: number = 3 * i;
    restFaceF32[j] = restF32[o]!;
    restFaceF32[j + 1] = restF32[o + 1]!;
    restFaceF32[j + 2] = restF32[o + 2]!;
  }
  const restDeltaScratch: Float64Array = new Float64Array(3 * face.length);
  const restTouchStamp: Uint32Array = new Uint32Array(face.length);
  let restTouchTick: number = 0;
  // What each expression alone does to the skin.
  const drawn: IUnit[] = [];
  for (const name of expressions) drawn.push(uniteNames([name]));
  function uniteNames(names: readonly string[]): IUnit {
    const current: PrepareEval = evalState();
    const { placed, morphs } = current.resolve(names);
    if (
      corrected === undefined &&
      bonesAtRest(placed.bones) &&
      !hasActiveFold(placed.bones)
    ) {
      const skin: Float32Array = restFaceF32.slice();
      if (restTouchTick === 0xffffffff) {
        restTouchStamp.fill(0);
        restTouchTick = 0;
      }
      ++restTouchTick;
      const touched: number[] = [];
      for (let t: number = 0; t < targets.length; ++t) {
        const w: number = morphs[t] ?? 0;
        if (w === 0) continue;
        const target: IAutoMovieMeshMorphTarget = targets[t]!;
        const tPos = target.positions;
        const tIdx = target.indices;
        if (tIdx !== null && tIdx !== undefined) {
          for (let row: number = 0; row < tIdx.length; ++row) {
            const v: number = tIdx[row]!;
            const off: number = offsets[v]!;
            if (off < 0) continue;
            const fi: number = off / 3;
            if (restTouchStamp[fi] !== restTouchTick) {
              restTouchStamp[fi] = restTouchTick;
              touched.push(fi);
              restDeltaScratch[off] = 0;
              restDeltaScratch[off + 1] = 0;
              restDeltaScratch[off + 2] = 0;
            }
            const rOff: number = 3 * row;
            restDeltaScratch[off] = restDeltaScratch[off]! + w * tPos[rOff]!;
            restDeltaScratch[off + 1] = restDeltaScratch[off + 1]! + w * tPos[rOff + 1]!;
            restDeltaScratch[off + 2] = restDeltaScratch[off + 2]! + w * tPos[rOff + 2]!;
          }
        } else {
          for (let fi: number = 0; fi < face.length; ++fi) {
            const v: number = face[fi]!;
            const vOff: number = 3 * v;
            const dx: number = tPos[vOff]!;
            const dy: number = tPos[vOff + 1]!;
            const dz: number = tPos[vOff + 2]!;
            if (dx === 0 && dy === 0 && dz === 0) continue;
            const off: number = 3 * fi;
            if (restTouchStamp[fi] !== restTouchTick) {
              restTouchStamp[fi] = restTouchTick;
              touched.push(fi);
              restDeltaScratch[off] = 0;
              restDeltaScratch[off + 1] = 0;
              restDeltaScratch[off + 2] = 0;
            }
            restDeltaScratch[off] = restDeltaScratch[off]! + w * dx;
            restDeltaScratch[off + 1] = restDeltaScratch[off + 1]! + w * dy;
            restDeltaScratch[off + 2] = restDeltaScratch[off + 2]! + w * dz;
          }
        }
      }
      if (touched.length > 1)
        touched.sort((a: number, b: number): number => a - b);
      const movedVertices: number[] = [];
      const changed: number[] = [];
      for (let k: number = 0; k < touched.length; ++k) {
        const i: number = touched[k]!;
        const v: number = face[i]!;
        const o: number = 3 * v;
        const j: number = 3 * i;
        skin[j] = rest[o]! + restDeltaScratch[j]!;
        skin[j + 1] = rest[o + 1]! + restDeltaScratch[j + 1]!;
        skin[j + 2] = rest[o + 2]! + restDeltaScratch[j + 2]!;
        const fx: number = skin[j]!;
        const fy: number = skin[j + 1]!;
        const fz: number = skin[j + 2]!;
        if (fx !== restF32[o] || fy !== restF32[o + 1] || fz !== restF32[o + 2])
          changed.push(i);
        const dx: number = fx - rest[o]!;
        const dy: number = fy - rest[o + 1]!;
        const dz: number = fz - rest[o + 2]!;
        if (dx * dx + dy * dy + dz * dz > leastShiftSq)
          movedVertices.push(v);
      }
      const faces: Int32Array = opening.facesOf(movedVertices);
      const faceBits: Map<number, number> = new Map();
      for (const t of faces) {
        const word: number = t >>> 5;
        faceBits.set(word, (faceBits.get(word) ?? 0) | (1 << (t & 31)));
      }
      const strainBits: Map<number, number> = opening.strainMask(skin, faces);
      const activeTargets: [number, number][] = [];
      for (let t: number = 0; t < targets.length; ++t) {
        const w: number = morphs[t] ?? 0;
        if (w !== 0) activeTargets.push([t, w]);
      }
      return {
        names,
        skin,
        changed: changed.length === 0 ? EMPTY_INT32 : Int32Array.from(changed),
        placed,
        faceBits,
        strainBits,
        uncoupled: names.every((name: string): boolean => free.has(name)),
        restBones: true,
        activeTargets,
      };
    }
    const posedSkin: Float64Array = current.skinSubset(placed, morphs, face);
    return unite(names, { skin: posedSkin, placed, morphs });
  }
  function unite(names: readonly string[], posed: IPose): IUnit {
    const skin: Float32Array = new Float32Array(3 * face.length);
    const movedVertices: number[] = [];
    const changed: number[] = [];
    for (let i: number = 0; i < face.length; ++i) {
      const v: number = face[i]!;
      const o: number = 3 * v;
      const j: number = 3 * i;
      const sx: number = posed.skin[o]!;
      const sy: number = posed.skin[o + 1]!;
      const sz: number = posed.skin[o + 2]!;
      skin[j] = sx;
      skin[j + 1] = sy;
      skin[j + 2] = sz;
      const fx: number = skin[j]!;
      const fy: number = skin[j + 1]!;
      const fz: number = skin[j + 2]!;
      if (fx !== restF32[o] || fy !== restF32[o + 1] || fz !== restF32[o + 2])
        changed.push(i);
      const dx: number = fx - rest[o]!;
      const dy: number = fy - rest[o + 1]!;
      const dz: number = fz - rest[o + 2]!;
      if (dx * dx + dy * dy + dz * dz > leastShiftSq)
        movedVertices.push(v);
    }
    const faces: Int32Array = opening.facesOf(movedVertices);
    const faceBits: Map<number, number> = new Map();
    for (const t of faces) {
      const word: number = t >>> 5;
      faceBits.set(word, (faceBits.get(word) ?? 0) | (1 << (t & 31)));
    }
    const strainBits: Map<number, number> = opening.strainMask(skin, faces);
    const activeTargets: [number, number][] = [];
    for (let t: number = 0; t < targets.length; ++t) {
      const w: number = posed.morphs[t] ?? 0;
      if (w !== 0) activeTargets.push([t, w]);
    }
    return {
      names,
      skin,
      changed: changed.length === 0 ? EMPTY_INT32 : Int32Array.from(changed),
      placed: posed.placed,
      faceBits,
      strainBits,
      uncoupled: names.every((name: string): boolean => free.has(name)),
      restBones: bonesAtRest(posed.placed.bones),
      activeTargets,
    };
  }
  const correctives: IAutoMovieMeshMorphTarget[] = [];
  const across: Map<IUnit, IUnit> = new Map();
  let triStart: Int32Array | undefined;
  let triFan: Int32Array | undefined;
  let vertexSym: Int8Array | undefined;

  function ensureAdjacency(): void {
    if (triStart !== undefined) return;
    const indices: ArrayLike<number> = mesh.indices!;
    const start: Int32Array = new Int32Array(vertexCount + 1);
    for (let k: number = 0; k < indices.length; ++k)
      ++start[indices[k]! + 1]!;
    for (let v: number = 0; v < vertexCount; ++v) start[v + 1]! += start[v]!;
    const write: Int32Array = start.slice(0, vertexCount);
    const fan: Int32Array = new Int32Array(indices.length);
    for (let k: number = 0; k < indices.length; ++k) {
      const v: number = indices[k]!;
      const slot: number = write[v]!;
      write[v] = slot + 1;
      fan[slot] = Math.floor(k / 3);
    }
    triStart = start;
    triFan = fan;
    vertexSym = new Int8Array(vertexCount);
  }

  function mirroredVertex(v: number, partners: Int32Array): number {
    const p: number = partners[v]!;
    if (
      p < 0 ||
      partners[p] !== v ||
      input.seen[v] !== input.seen[p] ||
      input.held[v] !== input.held[p]
    )
      return -1;
    const vo: number = 3 * v;
    const po: number = 3 * p;
    if (
      restF32[vo] !== restF32[po] ||
      restF32[vo + 1] !== restF32[po + 1] ||
      restF32[vo + 2] !== -restF32[po + 2]!
    )
      return -1;
    return p;
  }

  /** Lazily verify whether vertex `v` and its entire incident triangle fan mirror `partners[v]`. */
  function isSymmetricVertex(v: number, partners: Int32Array): boolean {
    if (vertexSym === undefined) ensureAdjacency();
    const cached: number = vertexSym![v]!;
    if (cached !== 0) return cached === 1;
    const p: number = mirroredVertex(v, partners);
    if (p < 0) {
      vertexSym![v] = -1;
      return false;
    }
    const start: Int32Array = triStart!;
    const fan: Int32Array = triFan!;
    const indices: ArrayLike<number> = mesh.indices!;
    const vBegin: number = start[v]!;
    const vEnd: number = start[v + 1]!;
    const pBegin: number = start[p]!;
    const pEnd: number = start[p + 1]!;
    if (vEnd - vBegin !== pEnd - pBegin) {
      vertexSym![v] = -1;
      vertexSym![p] = -1;
      return false;
    }
    for (let q: number = vBegin; q < vEnd; ++q) {
      const t: number = 3 * fan[q]!;
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      const pa: number = mirroredVertex(a, partners);
      const pb: number = mirroredVertex(b, partners);
      const pc: number = mirroredVertex(c, partners);
      if (pa < 0 || pb < 0 || pc < 0) {
        vertexSym![v] = -1;
        vertexSym![p] = -1;
        return false;
      }
      let ownCount: number = 0;
      for (let r: number = vBegin; r < vEnd; ++r) {
        const u: number = 3 * fan[r]!;
        if (sameOrientedTri(indices[u]!, indices[u + 1]!, indices[u + 2]!, a, b, c))
          ++ownCount;
      }
      let mirrorCount: number = 0;
      for (let r: number = pBegin; r < pEnd; ++r) {
        const u: number = 3 * fan[r]!;
        if (sameOrientedTri(indices[u]!, indices[u + 1]!, indices[u + 2]!, pa, pc, pb))
          ++mirrorCount;
      }
      if (ownCount !== mirrorCount) {
        vertexSym![v] = -1;
        vertexSym![p] = -1;
        return false;
      }
    }
    vertexSym![v] = 1;
    vertexSym![p] = 1;
    return true;
  }

  /** Whether every vertex in a pair's local read support (and its 1-ring fan) is mirror-symmetric. */
  function isSymmetricSupport(vertices: Iterable<number>): boolean {
    const partners: Int32Array | undefined = input.partners;
    if (partners === undefined) return false;
    for (const v of vertices)
      if (!isSymmetricVertex(v, partners)) return false;
    return true;
  }

  correct(drawn, false);
  // The halves with their own correctives serve the wholes.
  if (drawn.length === 2) {
    if (observeSubStage !== undefined) {
      observeSubStage({
        stage: "faceUnits",
        subStage: "mixTargets.detail",
        milliseconds: performance.now() - tStart,
        counts: {
          expressions: drawn.length,
          mirroredUnits: across.size,
          totalPairs,
          mirroredReused,
          solvedCalls,
          shapedCalls,
          correctives: correctives.length,
        },
      });
    }
    return correctives;
  }
  const byName: Map<string, IUnit> = new Map(
    drawn.map((unit) => [unit.names[0]!, unit]),
  );
  const whole: IUnit[] = [];
  for (const { names: [left] } of drawn) {
    if (!left!.endsWith("Left") || SIDEWAYS.test(left!)) continue;
    const right: IUnit | undefined = byName.get(
      left!.replace(/Left$/, "Right"),
    );
    if (!right) continue;
    const names: string[] = [left!, right.names[0]!];
    whole.push(uniteNames(names));
  }
  if (whole.length) correct(whole, true);
  if (observeSubStage !== undefined) {
    observeSubStage({
      stage: "faceUnits",
      subStage: "mixTargets.detail",
      milliseconds: performance.now() - tStart,
      counts: {
        expressions: drawn.length + whole.length,
        mirroredUnits: across.size,
        totalPairs,
        mirroredReused,
        solvedCalls,
        shapedCalls,
        correctives: correctives.length,
      },
    });
  }
  return correctives;

  function correct(units: readonly IUnit[], bilateral: boolean): void {
    // Only the units themselves survive between batches. Added targets can
    // change the pose of a pair, so each batch needs fresh solutions.
    reflections(units);
    const added: IAutoMovieMeshMorphTarget[] = [];
    const solvedPairs: Map<string, IStored | undefined> = new Map();
    const peers: readonly IUnit[] = bilateral ? [...drawn, ...units] : units;
    const prefix: number = peers.length - units.length;
    const neighbours = opening.indexMasks(peers.map((unit) => unit.faceBits));
    // A combination may move skin beyond either single pose. Post each
    // partial activation to its target, retaining the target's own index.
    const driven: number[] = [];
    const starts: number[] = [0];
    const full: number[] = [];
    for (let i: number = 0; i < targets.length; ++i) {
      const length: number = targets[i]!.weight?.factors.length ?? 0;
      if (length < 2) continue;
      driven.push(i);
      for (let left: number = length; left > 0; left -= 32)
        full.push(0xffffffff >>> (32 - Math.min(32, left)));
      starts.push(full.length);
    }
    const factors = driven.length === 0 ? undefined : AutoMovieGeometryRigPoseOperations.prepareShapeWeights(
      driven.flatMap((i) => {
        const target: IAutoMovieMeshMorphTarget = targets[i]!;
        return target.weight!.factors.map((factor) => ({
          name: target.name, weight: { factors: [factor] },
        }));
      }),
      poser,
    );
    const partial: number[][] = driven.map(() => []);
    const raised = factors && peers.map((unit, j) => {
      const values: readonly number[] = factors(unit.placed.posed);
      const masks = new Uint32Array(full.length);
      const active: number[] = [];
      let at: number = 0;
      for (let d: number = 0; d < driven.length; ++d) {
        const count: number = targets[driven[d]!]!.weight!.factors.length;
        let any: boolean = false;
        let all: boolean = true;
        for (let k: number = 0; k < count; ++k) {
          const value: number = values[at++]!;
          if (value === 0) all = false;
          else {
            any = true;
            masks[starts[d]! + (k >>> 5)]! |= 1 << (k & 31);
          }
        }
        if (any && !all) {
          partial[d]!.push(j);
          active.push(d);
        }
      }
      return { active, masks };
    });
    const support: Map<number, Int32Array> = new Map();
    // Keep the original order: a whole first visits unrelated singles,
    // then the later wholes. A pair is solved only once.
    for (let i: number = prefix; i < peers.length; ++i) {
      const a: IUnit = peers[i]!;
      const candidates: Set<number> = neighbours(i, prefix);
      const joint: Map<number, number[]> = new Map();
      if (raised) {
        const own = raised[i]!;
        for (const d of own.active)
          for (const j of partial[d]!) {
            if (j >= prefix && j <= i) continue;
            const other = raised[j]!;
            const end: number = starts[d + 1]!;
            let k: number = starts[d]!;
            while (k < end && ((own.masks[k]! | other.masks[k]!) >>> 0) === full[k]) ++k;
            if (k !== end) continue;
            candidates.add(j);
            const list: number[] | undefined = joint.get(j);
            if (list) list.push(driven[d]!);
            else joint.set(j, [driven[d]!]);
          }
      }
      for (const j of [...candidates].sort((p, q) => p - q)) {
        const b: IUnit = peers[j]!;
        if (j >= prefix || !a.names.includes(b.names[0]!)) visit(a, b, joint.get(j));
      }
    }

    function visit(a: IUnit, b: IUnit, joint: readonly number[] | undefined): void {
      if (a.names[0]!.startsWith(JAW) && b.names[0]!.startsWith(JAW)) return;
      ++totalPairs;
      const names: string[] = [...a.names, ...b.names];
      const aMirror: IUnit | undefined = across.get(a);
      const bMirror: IUnit | undefined = across.get(b);
      const canMirror: boolean = !joint && input.partners !== undefined &&
        aMirror !== undefined && bMirror !== undefined &&
        a.uncoupled && b.uncoupled;
      const key: string | undefined = canMirror
        ? nameHumanMixture([...aMirror!.names, ...bMirror!.names])
        : undefined;
      let result: ISolution | undefined;
      if (key !== undefined && solvedPairs.has(key)) {
        const mirrored: IStored | undefined = solvedPairs.get(key);
        if (!mirrored) {
          ++mirroredReused;
          return;
        }
        const reflected = reflectHumanShape(mirrored, input.partners!);
        if (reflected?.normals) {
          ++mirroredReused;
          result = {
            stored: { ...reflected, normals: reflected.normals },
            morphs: weigh(combine(a, b)!.posed),
          };
        }
      }
      if (!result) {
        ++solvedCalls;
        const own: string | undefined = key === undefined ? undefined : nameHumanMixture(names);
        const trackSupport: boolean = own !== undefined && own !== key;
        const solved = solve(a, b, names, joint, trackSupport);
        result = solved.solution;
        if (trackSupport && solved.symmetric) {
          // Only a reusable pair needs to retain its geometric normals.
          solvedPairs.set(
            own!,
            result && { ...result.stored, normals: result.stored.normals.slice() },
          );
        }
      }
      if (!result) return;
      // Target normals already present in this pose can differ on the
      // two sides, even when the unshaded openings are reflections.
      const { stored, morphs }: ISolution = result;
      removeNormals(stored.indices, stored.normals, morphs);
      added.push({
        name: `${names.join("_")}_opening`, ...stored, weight: { factors: names.map(weighHumanExpression) },
      });
    }

    function removeNormals(indices: ArrayLike<number>, normals: number[], morphs: readonly number[]): void {
      // The other targets shade their part of the mixture already.
      if (currentRowStamp === 0xffffffff) {
        rowStamp.fill(0);
        currentRowStamp = 0;
      }
      ++currentRowStamp;
      for (let row: number = 0; row < indices.length; ++row) {
        const v: number = indices[row]!;
        rowStamp[v] = currentRowStamp;
        rowOf[v] = row;
      }
      for (let i: number = 0; i < targets.length; ++i) {
        const weight: number = morphs[i] ?? 0;
        const target: IAutoMovieMeshMorphTarget = targets[i]!;
        if (weight === 0 || !target.normals) continue;
        const targetIndices = target.indices;
        const targetNormals = target.normals;
        const count: number = target.positions.length / 3;
        for (let from: number = 0; from < count; ++from) {
          const v: number = targetIndices ? targetIndices[from]! : from;
          if (rowStamp[v] !== currentRowStamp) continue;
          const row: number = rowOf[v]!;
          for (let axis: number = 0; axis < 3; ++axis)
            normals[3 * row + axis]! -= weight * targetNormals[3 * from + axis]!;
        }
      }
    }
    if (added.length === 0) return;
    correctives.push(...added);
    targets.push(...added);
    // Only a later pose needs the additional targets in its evaluator.
    evaluator = undefined;

    /** Apply only an explicit sparse list of `[targetIndex, weight]` pairs onto `poseScratch` for `subset`. */
    function skinSparseRest(
      activePairs: readonly (readonly [number, number])[],
      subset: Int32Array,
    ): Float64Array {
      if (subsetTick === 0xffffffff) {
        subsetStamp.fill(0);
        subsetTick = 0;
      }
      ++subsetTick;
      for (let i: number = 0; i < subset.length; ++i) {
        const v: number = subset[i]!;
        subsetStamp[v] = subsetTick;
        const o: number = 3 * v;
        poseScratch[o] = rest[o]!;
        poseScratch[o + 1] = rest[o + 1]!;
        poseScratch[o + 2] = rest[o + 2]!;
      }
      for (let p: number = 0; p < activePairs.length; ++p) {
        const pair = activePairs[p]!;
        const w: number = pair[1];
        if (w === 0) continue;
        const target: IAutoMovieMeshMorphTarget = targets[pair[0]]!;
        const tPos = target.positions;
        const tIdx = target.indices;
        if (tIdx !== null && tIdx !== undefined) {
          for (let row: number = 0; row < tIdx.length; ++row) {
            const v: number = tIdx[row]!;
            if (subsetStamp[v] !== subsetTick) continue;
            const o: number = 3 * v;
            const rOff: number = 3 * row;
            poseScratch[o] = poseScratch[o]! + w * tPos[rOff]!;
            poseScratch[o + 1] = poseScratch[o + 1]! + w * tPos[rOff + 1]!;
            poseScratch[o + 2] = poseScratch[o + 2]! + w * tPos[rOff + 2]!;
          }
        } else {
          for (let i: number = 0; i < subset.length; ++i) {
            const o: number = 3 * subset[i]!;
            poseScratch[o] = poseScratch[o]! + w * tPos[o]!;
            poseScratch[o + 1] = poseScratch[o + 1]! + w * tPos[o + 1]!;
            poseScratch[o + 2] = poseScratch[o + 2]! + w * tPos[o + 2]!;
          }
        }
      }
      return poseScratch;
    }

    /** The shape that opens what a pair folds, or nothing where it folds too little or stays folded. */
    function solve(
      a: IUnit,
      b: IUnit,
      names: readonly string[],
      joint: readonly number[] | undefined,
      trackSupport: boolean,
    ): { readonly solution: ISolution | undefined; readonly symmetric: boolean } {
      const parts: IHumanSkinOpening.IPair = [a.skin, b.skin];
      if (!joint &&
        !opening.turnsTogether(parts, a.faceBits, b.faceBits, LOOK * leastTurned, a.strainBits, b.strainBits))
        return {
          solution: undefined,
          symmetric: trackSupport && opening.sharedCorners(
            a.faceBits, b.faceBits, (v: number): boolean => isSymmetricVertex(v, input.partners!),
          ),
        };
      const directRest: boolean =
        !joint &&
        across.has(a) &&
        across.has(b) &&
        a.uncoupled &&
        b.uncoupled &&
        a.restBones &&
        b.restBones &&
        corrected === undefined &&
        !hasActiveFold(restBones);
      let placed: IHumanPlacedRig;
      let morphs: readonly number[] | undefined;
      let directPairs: readonly (readonly [number, number])[] | undefined;
      let both: Int32Array = common(a, b);
      let skin: Float64Array;
      let checkVerts: Int32Array;
      if (directRest) {
        if (both.length === 0) return { solution: undefined, symmetric: trackSupport };
        directPairs = [...a.activeTargets, ...b.activeTargets];
        checkVerts = opening.verticesOf(both);
        skin = skinSparseRest(directPairs, checkVerts);
        placed = a.placed;
      } else {
        const current: PrepareEval = evalState();
        const resolved = current.resolve(
          names,
          combine(a, b) ?? combine(b, a),
        );
        placed = resolved.placed;
        morphs = resolved.morphs;
        if (joint) {
          const faces: Set<number> = new Set(both);
          for (const i of joint) {
            if (!morphs[i]) continue;
            let affected: Int32Array | undefined = support.get(i);
            if (affected === undefined) {
              affected = opening.facesOf(targets[i]!.indices ?? face);
              support.set(i, affected);
            }
            for (const t of affected) faces.add(t);
          }
          both = Int32Array.from(faces).sort();
        }
        if (both.length === 0) return { solution: undefined, symmetric: trackSupport };
        checkVerts = opening.verticesOf(both);
        skin = current.skinSubset(placed, morphs, checkVerts);
      }
      const before = opening.inspectTurned(skin, parts, both);
      if (before.area < leastTurned)
        return {
          solution: undefined,
          symmetric: trackSupport && isSymmetricSupport(checkVerts),
        };
      const openPlan = opening.openPlan(before.triangles);
      const openVerts: Int32Array = openPlan.support;
      if (directPairs !== undefined) {
        skinSparseRest(directPairs, openVerts);
        const dense: number[] = new Array<number>(targets.length).fill(0);
        for (let p: number = 0; p < directPairs.length; ++p)
          dense[directPairs[p]![0]]! += directPairs[p]![1];
        morphs = dense;
      } else {
        evalState().skinSubset(placed, morphs!, openVerts);
      }
      const { bones }: IHumanPlacedRig = placed;
      const shifts: Map<number, AutoMovieVector3Tuple> = opening.open(
        skin,
        parts,
        both,
        undefined,
        before.triangles,
        openPlan,
      );
      const moved: number[] = [];
      for (const [v, shift] of shifts) {
        if (
          shift[0] * shift[0] + shift[1] * shift[1] + shift[2] * shift[2] <=
          leastShiftSq
        )
          continue;
        moved.push(v);
      }
      const symmetricSupport = (): boolean => {
        if (!trackSupport) return false;
        if (!isSymmetricSupport(checkVerts)) return false;
        return shifts.size === 0 || isSymmetricSupport(opening.surround(shifts.keys()));
      };
      if (moved.length === 0)
        return { solution: undefined, symmetric: symmetricSupport() };
      // The pose belongs to this call until the next pair. Save the exact
      // coordinates in shift order, including neighbours outside the face.
      if (saved.length < 3 * moved.length)
        saved = new Float64Array(3 * moved.length);
      let at: number = 0;
      for (const v of moved) {
        const o: number = 3 * v;
        const shift: AutoMovieVector3Tuple = shifts.get(v)!;
        for (let axis: number = 0; axis < 3; ++axis) {
          saved[at++] = skin[o + axis]!;
          skin[o + axis]! += shift[axis]!;
        }
      }
      try {
        if (opening.turned(skin, parts, both) > before.area / 2)
          return { solution: undefined, symmetric: symmetricSupport() };
        const back: ReturnType<typeof turnBack> = directPairs !== undefined
          ? (_v: number, normal: readonly number[], out: number[]): void => {
              out[0] = normal[0]!;
              out[1] = normal[1]!;
              out[2] = normal[2]!;
            }
          : turnBack(bones, opening.surround(moved));
        const turned: number[] = [0, 0, 0];
        for (const v of moved) {
          back(v, shifts.get(v)!, turned);
          storedScratch.set(turned, 3 * v);
        }
        ++shapedCalls;
        const { indices, positions, normals }: ReturnType<IHumanMixTargetInput["shape"]> = shape(
          storedScratch,
          moved.slice().sort((p: number, q: number): number => p - q),
          {
            at: (v: number, out: number[]): void => {
              for (let axis: number = 0; axis < 3; ++axis)
                out[axis] = skin[3 * v + axis]!;
            },
            back,
          },
        );
        return {
          solution: { stored: { indices, positions, normals }, morphs: morphs! },
          symmetric: symmetricSupport(),
        };
      } finally {
        at = 0;
        for (const v of moved) {
          const o: number = 3 * v;
          skin[o] = saved[at++]!;
          skin[o + 1] = saved[at++]!;
          skin[o + 2] = saved[at++]!;
          storedScratch[o] = 0;
          storedScratch[o + 1] = 0;
          storedScratch[o + 2] = 0;
        }
      }
    }
  }

  /** An expression consisting solely of uncoupled channels
   * changes the weights of shapes but leaves the other pose's bones alone.
   * Read the settled channel values, which may have been clipped.
   */
  function combine(unit: IUnit, base: IUnit): IHumanPlacedRig | undefined {
    if (!unit.uncoupled || !across.has(unit))
      return undefined;
    const { bones, posed }: IHumanPlacedRig = base.placed;
    const values: Float64Array = posed.values.slice();
    for (const name of unit.names) {
      const i: number = free.get(name)!;
      values[i] = unit.placed.posed.values[i]!;
    }
    return { bones, posed: { frames: posed.frames, values } };
  }

  /** The unit of the same expressions on the other side, where the changed skin under both is reflected. */
  function reflections(units: readonly IUnit[]): void {
    const { partners }: IHumanMixTargetInput = input;
    if (partners === undefined) return;
    const byNames: ReadonlyMap<string, IUnit> = new Map(
      units.map((unit): [string, IUnit] => [nameHumanMixture(unit.names), unit]),
    );
    for (const unit of units) {
      const other: IUnit | undefined = byNames.get(
        nameHumanMixture(unit.names.map(nameHumanAcross)),
      );
      if (other === undefined) continue;
      if (across.get(other) === unit) {
        across.set(unit, other);
        continue;
      }
      if (unit.changed.length !== other.changed.length) continue;
      let match: boolean = true;
      for (let k: number = 0; k < unit.changed.length; ++k) {
        const i: number = unit.changed[k]!;
        const v: number = face[i]!;
        const p: number = partners[v]!;
        if (p < 0) {
          match = false;
          break;
        }
        const to: number = offsets[p]!;
        if (to < 0 || partners[p] !== v) {
          match = false;
          break;
        }
        const from: number = 3 * i;
        const vo: number = 3 * v;
        const po: number = 3 * p;
        if (
          unit.skin[from] !== other.skin[to] ||
          unit.skin[from + 1] !== other.skin[to + 1] ||
          unit.skin[from + 2] !== -other.skin[to + 2]! ||
          restF32[vo] !== restF32[po] ||
          restF32[vo + 1] !== restF32[po + 1] ||
          restF32[vo + 2] !== -restF32[po + 2]!
        ) {
          match = false;
          break;
        }
      }
      if (match) across.set(unit, other);
    }
  }
}

/** Whether oriented triangle `(a, b, c)` equals a cyclic rotation of `(x, y, z)`. */
function sameOrientedTri(
  a: number,
  b: number,
  c: number,
  x: number,
  y: number,
  z: number,
): boolean {
  return (
    (a === x && b === y && c === z) ||
    (a === y && b === z && c === x) ||
    (a === z && b === x && c === y)
  );
}

/** Numeric FNV-1a hash over binary64 words of skeleton frames (avoids decimal stringification). */
function hashFrames(
  frames: Float64Array,
  words: Int32Array,
  float: Float64Array,
): number {
  let h: number = 2166136261;
  for (let i: number = 0; i < frames.length; ++i) {
    float[0] = frames[i]!;
    h = Math.imul(h ^ words[0]!, 16777619);
    h = Math.imul(h ^ words[1]!, 16777619);
  }
  return h | 0;
}

function sameFrames(a: Float64Array, b: Float64Array): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i], b[i])) return false;
  return true;
}

/** Channels that can neither move a joint nor alter another value. */
function independentChannels(
  { coordinates, couplings }: AutoMovieGeometryRigPoseOperations.INumberedRig,
): ReadonlyMap<string, number> {
  const used = new Set<number>();
  for (const { by } of coordinates) if (by) used.add(by.coordinate);
  for (const tie of couplings) {
    if (tie.type === "loop") continue;
    if (tie.type === "latch") {
      used.add(tie.locked);
      used.add(tie.by);
      continue;
    }
    if (tie.while) for (const term of tie.while) used.add(term.coordinate);
    if (tie.type === "sum") {
      for (const i of tie.coordinates) used.add(i);
      if (tie.times) for (const i of tie.times) used.add(i);
    } else {
      used.add(tie.follower);
      if (tie.type !== "swing") used.add(tie.leader);
    }
  }
  const free = new Map<string, number>();
  coordinates.forEach(({ of, motion, by }, i) => {
    if (motion === "channel" && !by && !used.has(i)) free.set(of, i);
  });
  return free;
}

/** The rows of a stored shape. */
type IStored = ReturnType<IHumanMixTargetInput["shape"]>;

interface ISolution {
  readonly stored: IStored;
  readonly morphs: readonly number[];
}

const EMPTY_INT32: Int32Array = new Int32Array(0);

/** Ascending intersection of two units' moved face sets via packed membership testing. */
function common(a: IUnit, b: IUnit): Int32Array {
  const [small, large]: [IUnit, IUnit] =
    a.faceBits.size <= b.faceBits.size ? [a, b] : [b, a];
  const list: number[] = [];
  for (const [word, bits] of small.faceBits) {
    let shared: number = bits & (large.faceBits.get(word) ?? 0);
    while (shared !== 0) {
      list.push(32 * word + 31 - Math.clz32(shared & -shared));
      shared &= shared - 1;
    }
  }
  return list.length === 0 ? EMPTY_INT32 : Int32Array.from(list);
}

/** One expression, or both halves of one, with the skin under it alone. */
interface IUnit {
  names: readonly string[];
  skin: ArrayLike<number>;
  /** Packed face indices whose posed Float32 coordinates differ from `restF32`. */
  changed: Int32Array;
  placed: IHumanPlacedRig;

  /** Nonempty words of moved triangles in ascending order. */
  faceBits: ReadonlyMap<number, number>;
  /** Subset of `faceBits` exceeding the single-pose half-turnover strain bound. */
  strainBits: ReadonlyMap<number, number>;
  /** Whether all channels in this unit are uncoupled (`free`). */
  uncoupled: boolean;
  /** Whether this unit leaves all skeleton bones at their exact rest transforms. */
  restBones: boolean;
  /** Non-zero `[targetIndex, weight]` pairs active in this single unit. */
  activeTargets: readonly (readonly [number, number])[];
}

interface IOffsets {
  readonly frames: Float64Array;
  readonly data: Float64Array;
}

interface IPose {
  skin: Float64Array;
  placed: IHumanPlacedRig;

  /** The weight of each target. */
  morphs: readonly number[];
}

/** Prefix of the channels that move the jaw. */
const JAW: string = "jaw";

/** Channels that move the whole jaw or mouth to the left. They are no left half. */
const SIDEWAYS: RegExp = /^(jaw|mouth)Left$/;

/** Own: share of the least turned area from which the plain sum of two poses is worth posing. */
const LOOK: number = 0.3;
