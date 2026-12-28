import {
  AutoMovieGeometrySkinning,
  AutoMovieGeometryRigPoseOperations as RigPose,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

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
  if (expressions.length < 2) return [];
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
  );
  // An expression moves the face alone, so only its vertices are posed.
  const face: Int32Array = Int32Array.from(opening.surround(input.vertices));
  for (let i: number = 0; i < face.length; ++i) offsets[face[i]!] = 3 * i;
  const corrected: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, restBones);
  // Cache corrective bone offsets by numeric hash + exact Float64Array match
  // (never converting skeleton frames to decimal strings).
  const frameWords: Int32Array = new Int32Array(2);
  const frameFloat: Float64Array = new Float64Array(frameWords.buffer);
  const offsetBuckets: Map<number, IOffsets[]> = new Map();
  let active: IOffsets | undefined;
  let activeOffsets: Float64Array | undefined;
  let restored: Float64Array | undefined;
  function readOffset(frames: Float64Array, bones: IHumanPlacedRig["bones"]): Float64Array | undefined {
    if (corrected === undefined) return undefined;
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
  let saved: Float64Array = new Float64Array(0);
  const storedScratch: Float64Array = new Float64Array(rest.length);
  const rowOf: Int32Array = new Int32Array(vertexCount);
  const rowStamp: Uint32Array = new Uint32Array(vertexCount);
  let currentRowStamp: number = 0;
  type Read = (names: readonly string[], posed?: IHumanPlacedRig) => IPose;
  let read: Read | undefined;

  function pose(names: readonly string[], placed?: IHumanPlacedRig): IPose {
    return (read ??= prepare())(names, placed);
  }

  /** The posing of the skin under every target there is so far. */
  function prepare(): Read {
    const place: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...mesh, targets },
        restBones,
      );
    const weigh: ReturnType<typeof RigPose.prepareShapeWeights> =
      RigPose.prepareShapeWeights(targets, poser);
    return (names: readonly string[], known?: IHumanPlacedRig): IPose => {
      const placed: IHumanPlacedRig = known ?? placeRig(
        names.map((of: string) => ({ coordinate: { of }, value: 1 })),
      );
      const { posed, bones }: IHumanPlacedRig = placed;
      const morphs: readonly number[] = weigh(posed);
      const skin: Float64Array = place(
        bones,
        poseScratch,
        morphs,
        face,
        readOffset(posed.frames, bones),
      );
      return { skin, placed, morphs };
    };
  }

  const free = independentChannels(poser.rig);
  // What each expression alone does to the skin.
  const drawn: IUnit[] = [];
  for (const name of expressions) drawn.push(unite([name], pose([name])));
  function unite(names: readonly string[], posed: IPose): IUnit {
    const skin: Float32Array = new Float32Array(3 * face.length);
    const movedVertices: number[] = [];
    for (let i: number = 0; i < face.length; ++i) {
      const v: number = face[i]!;
      const o: number = 3 * v;
      const j: number = 3 * i;
      skin[j] = posed.skin[o]!;
      skin[j + 1] = posed.skin[o + 1]!;
      skin[j + 2] = posed.skin[o + 2]!;
      const dx: number = skin[j]! - rest[o]!;
      const dy: number = skin[j + 1]! - rest[o + 1]!;
      const dz: number = skin[j + 2]! - rest[o + 2]!;
      if (dx * dx + dy * dy + dz * dz > leastShiftSq)
        movedVertices.push(v);
    }
    const faces: Int32Array = opening.facesOf(movedVertices);
    const faceBits: Map<number, number> = new Map();
    for (const t of faces) {
      const word: number = t >>> 5;
      faceBits.set(word, (faceBits.get(word) ?? 0) | (1 << (t & 31)));
    }
    return {
      names,
      skin,
      placed: posed.placed,
      faceBits,
      uncoupled: names.every((name: string): boolean => free.has(name)),
    };
  }
  const correctives: IAutoMovieMeshMorphTarget[] = [];
  const across: Map<IUnit, IUnit> = new Map();
  let symmetricFace: boolean | undefined;
  /** Lazily verify whether the face mesh, constraints and rest positions are mirror-symmetric across `partners`. */
  function isSymmetricFace(): boolean {
    if (symmetricFace !== undefined) return symmetricFace;
    const partners: Int32Array | undefined = input.partners;
    if (partners === undefined) {
      symmetricFace = false;
      return false;
    }
    for (let i: number = 0; i < face.length; ++i) {
      const v: number = face[i]!;
      const p: number = partners[v]!;
      if (
        p < 0 ||
        partners[p] !== v ||
        input.seen[v] !== input.seen[p] ||
        input.held[v] !== input.held[p]
      ) {
        symmetricFace = false;
        return false;
      }
      const vo: number = 3 * v;
      const po: number = 3 * p;
      if (
        restF32[vo] !== restF32[po] ||
        restF32[vo + 1] !== restF32[po + 1] ||
        restF32[vo + 2] !== -restF32[po + 2]!
      ) {
        symmetricFace = false;
        return false;
      }
    }
    const indices: ArrayLike<number> = mesh.indices!;
    const triBuckets: Map<number, number[]> = new Map();
    const touched: number[] = [];
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (offsets[a]! < 0 && offsets[b]! < 0 && offsets[c]! < 0) continue;
      const pa: number = partners[a]!;
      const pb: number = partners[b]!;
      const pc: number = partners[c]!;
      if (
        pa < 0 ||
        pb < 0 ||
        pc < 0 ||
        partners[pa] !== a ||
        partners[pb] !== b ||
        partners[pc] !== c ||
        input.seen[a] !== input.seen[pa] ||
        input.seen[b] !== input.seen[pb] ||
        input.seen[c] !== input.seen[pc] ||
        input.held[a] !== input.held[pa] ||
        input.held[b] !== input.held[pb] ||
        input.held[c] !== input.held[pc]
      ) {
        symmetricFace = false;
        return false;
      }
      addOrientedTri(triBuckets, a, b, c);
      touched.push(pa, pc, pb);
    }
    for (let t: number = 0; t < touched.length; t += 3) {
      if (!hasOrientedTri(triBuckets, touched[t]!, touched[t + 1]!, touched[t + 2]!)) {
        symmetricFace = false;
        return false;
      }
    }
    symmetricFace = true;
    return true;
  }

  correct(drawn, false);
  // The halves with their own correctives serve the wholes.
  if (drawn.length === 2) return correctives;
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
    whole.push(unite(names, pose(names)));
  }
  if (whole.length) correct(whole, true);
  return correctives;

  function correct(units: readonly IUnit[], bilateral: boolean): void {
    // Only the units themselves survive between batches. Added targets can
    // change the pose of a pair, so each batch needs fresh solutions.
    reflections(units);
    const added: IAutoMovieMeshMorphTarget[] = [];
    const solvedPairs: Map<string, IStored | undefined> = new Map();
    // Each factor drives a target of its own here, so an expression tells which factors it raises.
    const driven: IAutoMovieMeshMorphTarget[] = targets.filter((
      { weight }: IAutoMovieMeshMorphTarget,
    ): boolean =>
      (weight?.factors.length ?? 0) > 1);
    const drivenCount: number = driven.length;
    const drivenCompact: boolean = driven.every(
      ({ weight }: IAutoMovieMeshMorphTarget): boolean =>
        weight!.factors.length <= 30,
    );
    const fullMasks: Int32Array = drivenCompact
      ? Int32Array.from(
          driven,
          ({ weight }: IAutoMovieMeshMorphTarget): number =>
            (1 << weight!.factors.length) - 1,
        )
      : EMPTY_INT32;
    const factors: ReturnType<typeof RigPose.prepareShapeWeights> | null =
      drivenCount === 0
        ? null
        : RigPose.prepareShapeWeights(
            driven.flatMap(({ name, weight }: IAutoMovieMeshMorphTarget) =>
              weight!.factors.map((factor) => ({
                name,
                weight: { factors: [factor] },
              })),
            ),
            poser,
          );
    const raised: Map<IUnit, boolean[]> = new Map();
    const raisedCompact: Map<
      IUnit,
      { readonly masks: Int32Array; readonly partials: Int32Array }
    > = new Map();
    const raise = (unit: IUnit): boolean[] => {
      const known: boolean[] | undefined = raised.get(unit);
      if (known) return known;
      const list: boolean[] = factors!(unit.placed.posed).map(
        (value: number): boolean => value !== 0,
      );
      raised.set(unit, list);
      return list;
    };
    const raiseCompact = (
      unit: IUnit,
    ): { readonly masks: Int32Array; readonly partials: Int32Array } => {
      const known = raisedCompact.get(unit);
      if (known) return known;
      const values: readonly number[] = factors!(unit.placed.posed);
      const masks: Int32Array = new Int32Array(drivenCount);
      const partialList: number[] = [];
      let at: number = 0;
      for (let d: number = 0; d < drivenCount; ++d) {
        const len: number = driven[d]!.weight!.factors.length;
        let mask: number = 0;
        for (let k: number = 0; k < len; ++k, ++at) {
          const value: number = values[at]!;
          if (value !== 0) mask |= 1 << k;
        }
        masks[d] = mask;
        if (mask !== 0 && mask !== fullMasks[d]!) partialList.push(d);
      }
      const entry = { masks, partials: Int32Array.from(partialList) };
      raisedCompact.set(unit, entry);
      return entry;
    };
    /** Whether two expressions raise a target that neither raises alone, so that the sum of their poses misses it. */
    const raiseTogether = (a: IUnit, b: IUnit): boolean => {
      if (drivenCount === 0) return false;
      if (drivenCompact) {
        const ra = raiseCompact(a);
        const rb = raiseCompact(b);
        const pa: Int32Array = ra.partials;
        const pb: Int32Array = rb.partials;
        if (pa.length === 0 || pb.length === 0) return false;
        const [iter, otherMasks] =
          pa.length <= pb.length ? [pa, rb.masks] : [pb, ra.masks];
        const ownMasks = pa.length <= pb.length ? ra.masks : rb.masks;
        for (let i: number = 0; i < iter.length; ++i) {
          const d: number = iter[i]!;
          const other: number = otherMasks[d]!;
          if (other !== 0 && other !== fullMasks[d]! && (ownMasks[d]! | other) === fullMasks[d]!)
            return true;
        }
        return false;
      }
      const [first, second]: [boolean[], boolean[]] = [raise(a), raise(b)];
      let at: number = 0;
      return driven.some(({ weight }: IAutoMovieMeshMorphTarget): boolean => {
        let [one, other, both]: [boolean, boolean, boolean] = [true, true, true];
        for (let k: number = 0; k < weight!.factors.length; ++k, ++at) {
          one &&= first[at]!;
          other &&= second[at]!;
          both &&= first[at]! || second[at]!;
        }
        return both && !one && !other;
      });
    };
    // Keep the original order: a whole first visits unrelated singles,
    // then the later wholes. Disjoint poses can still raise a driven target.
    const peers: readonly IUnit[] = bilateral ? [...drawn, ...units] : units;
    const prefix: number = peers.length - units.length;
    const byWord: Map<number, number[]> = new Map();
    const byFactor: Map<number, number[]> = new Map();
    function post(index: Map<number, number[]>, key: number, j: number): void {
      const prior: number[] | undefined = index.get(key);
      if (prior) prior.push(j);
      else index.set(key, [j]);
    }
    for (let j: number = 0; j < peers.length; ++j) {
      const unit: IUnit = peers[j]!;
      for (const word of unit.faceBits.keys()) post(byWord, word, j);
      if (drivenCount && drivenCompact)
        for (const d of raiseCompact(unit).partials) post(byFactor, d, j);
    }
    for (let i: number = 0; i < units.length; ++i) {
      const a: IUnit = units[i]!;
      const candidates: Set<number> = new Set();
      for (const [word, mask] of a.faceBits)
        for (const j of byWord.get(word)!)
          if ((j < prefix || j > prefix + i) && (peers[j]!.faceBits.get(word)! & mask))
            candidates.add(j);
      if (drivenCount && drivenCompact) {
        for (const d of raiseCompact(a).partials)
          for (const j of byFactor.get(d)!) {
            if (j >= prefix && j <= prefix + i) continue;
            if ((raiseCompact(a).masks[d]! | raiseCompact(peers[j]!).masks[d]!) === fullMasks[d])
              candidates.add(j);
          }
      } else if (drivenCount)
        for (let j: number = 0; j < peers.length; ++j)
          if ((j < prefix || j > prefix + i) && raiseTogether(a, peers[j]!))
            candidates.add(j);
      for (const j of [...candidates].sort((p, q) => p - q)) {
        const b: IUnit = peers[j]!;
        if (j >= prefix || !a.names.includes(b.names[0]!)) visit(a, b);
      }
    }

    function visit(a: IUnit, b: IUnit): void {
      if (a.names[0]!.startsWith(JAW) && b.names[0]!.startsWith(JAW)) return;
      const names: string[] = [...a.names, ...b.names];
      const key: string = nameHumanMixture(names);
      let stored: IStored | undefined;
      let reused: boolean = false;
      const aMirror: IUnit | undefined = across.get(a);
      const bMirror: IUnit | undefined = across.get(b);
      if (
        aMirror !== undefined &&
        bMirror !== undefined &&
        a.uncoupled &&
        b.uncoupled &&
        isSymmetricFace() &&
        !raiseTogether(a, b) &&
        !raiseTogether(aMirror, bMirror)
      ) {
        const mirrorKey: string = nameHumanMixture([
          ...aMirror.names,
          ...bMirror.names,
        ]);
        if (solvedPairs.has(mirrorKey)) {
          const mirrored: IStored | undefined = solvedPairs.get(mirrorKey);
          if (mirrored === undefined) {
            stored = undefined;
            reused = true;
          } else {
            const reflected = reflectHumanShape(mirrored, input.partners!);
            if (reflected !== undefined) {
              stored = reflected;
              reused = true;
            }
          }
        }
      }
      if (!reused) stored = solve(a, b, names);
      solvedPairs.set(key, stored);
      // The lips' contact may already have a target of its own for the same pair.
      if (stored) added.push({
        name: `${names.join("_")}_opening`, ...stored, weight: { factors: names.map(weighHumanExpression) },
      });
    }
    if (added.length === 0) return;
    correctives.push(...added);
    targets.push(...added);
    // Only a later pose needs the additional targets in its evaluator.
    read = undefined;

    /** The shape that opens what a pair folds, or nothing where it folds too little or stays folded. */
    function solve(
      a: IUnit,
      b: IUnit,
      names: readonly string[],
    ): IStored | undefined {
      const parts: IHumanSkinOpening.IPair = [a.skin, b.skin];
      if (!raiseTogether(a, b) &&
        !opening.turnsTogether(parts, a.faceBits, b.faceBits, LOOK * leastTurned))
        return undefined;
      const both: Int32Array = common(a, b);
      const { skin, placed: { bones }, morphs }: IPose = pose(
        names,
        combine(a, b) ?? combine(b, a),
      );
      const before = opening.inspectTurned(skin, parts, both);
      if (before.area < leastTurned) return undefined;
      const shifts: Map<number, AutoMovieVector3Tuple> = opening.open(
        skin,
        parts,
        both,
        undefined,
        before.triangles,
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
      if (moved.length === 0) return undefined;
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
          return undefined;
        const back: ReturnType<typeof turnBack> = turnBack(
          bones,
          opening.surround(moved),
        );
        const turned: number[] = [0, 0, 0];
        for (const v of moved) {
          back(v, shifts.get(v)!, turned);
          storedScratch.set(turned, 3 * v);
        }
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
        return { indices, positions, normals };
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

  /** A reflected expression consisting solely of uncoupled channels
   * changes the weights of shapes but leaves the other pose's bones alone.
   * Read the settled channel values, which may have been clipped.
   */
  function combine(unit: IUnit, base: IUnit): IHumanPlacedRig | undefined {
    if (!across.has(unit) || !unit.uncoupled)
      return undefined;
    const { bones, posed }: IHumanPlacedRig = base.placed;
    const values: Float64Array = posed.values.slice();
    for (const name of unit.names) {
      const i: number = free.get(name)!;
      values[i] = unit.placed.posed.values[i]!;
    }
    return { bones, posed: { frames: posed.frames, values } };
  }

  /** The unit of the same expressions on the other side, where the skin under both is reflected. */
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
      if (across.get(other) === unit || face.every((v: number, i: number): boolean => {
        const from: number = 3 * i;
        const to: number = offsets[partners[v]!]!;
        return to >= 0 && unit.skin[from] === other.skin[to] &&
          unit.skin[from + 1] === other.skin[to + 1] &&
          unit.skin[from + 2] === -other.skin[to + 2]!;
      })) across.set(unit, other);
    }
  }
}

/** Record an oriented triangle `(a, b, c)` rotated to start at its smallest vertex. */
function addOrientedTri(
  buckets: Map<number, number[]>,
  a: number,
  b: number,
  c: number,
): void {
  let k: number;
  let u: number;
  let v: number;
  if (a <= b && a <= c) {
    k = a;
    u = b;
    v = c;
  } else if (b <= c) {
    k = b;
    u = c;
    v = a;
  } else {
    k = c;
    u = a;
    v = b;
  }
  let bucket = buckets.get(k);
  if (bucket === undefined) {
    bucket = [];
    buckets.set(k, bucket);
  }
  bucket.push(u, v);
}

/** Whether oriented triangle `(a, b, c)` was recorded in `buckets`. */
function hasOrientedTri(
  buckets: ReadonlyMap<number, readonly number[]>,
  a: number,
  b: number,
  c: number,
): boolean {
  let k: number;
  let u: number;
  let v: number;
  if (a <= b && a <= c) {
    k = a;
    u = b;
    v = c;
  } else if (b <= c) {
    k = b;
    u = c;
    v = a;
  } else {
    k = c;
    u = a;
    v = b;
  }
  const bucket = buckets.get(k);
  if (bucket === undefined) return false;
  for (let i: number = 0; i < bucket.length; i += 2)
    if (bucket[i] === u && bucket[i + 1] === v) return true;
  return false;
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
  { coordinates, couplings }: RigPose.INumberedRig,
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
type IStored = Pick<IAutoMovieMeshMorphTarget, "indices" | "positions" | "normals">;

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
  placed: IHumanPlacedRig;

  /** Nonempty words of moved triangles in ascending order. */
  faceBits: ReadonlyMap<number, number>;
  /** Whether all channels in this unit are uncoupled (`free`). */
  uncoupled: boolean;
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
