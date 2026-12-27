import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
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
 * with the pairs that raise a target neither raises alone.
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
  const opening: IHumanSkinOpening = prepareHumanSkinOpening({
    positions: mesh.positions,
    indices: mesh.indices!,
    seen: input.seen,
    held: input.held,
  });
  const wordCount: number = (opening.faceCount + 31) >>> 5;
  const turnBack: ReturnType<typeof prepareHumanSkinTurnBack> = prepareHumanSkinTurnBack(
    mesh,
    restBones,
  );
  // An expression moves the face alone, so only its vertices are posed.
  const face: Int32Array = Int32Array.from(
    AutoMovieGeometryMeshInspectionOperations.spreadMeshVertices(
      mesh.indices!,
      input.vertices,
    ),
  );
  const corrected: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, restBones);
  // The pose alone decides these offsets, and most expressions share the pose at rest.
  const offsets: Map<string, Float64Array> = new Map();
  // Reusable scratch buffers: only `face` (and local `moved`) vertices change per pose.
  const rest: ArrayLike<number> = mesh.positions;
  const restF32: Float32Array = input.restPositions ?? Float32Array.from(rest);
  const poseScratch: Float64Array = Float64Array.from(rest);
  let saved: Float64Array = new Float64Array(0);
  const storedScratch: Float64Array = new Float64Array(rest.length);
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
      const key: string = posed.frames.join();
      if (corrected && !offsets.has(key))
        offsets.set(key, corrected(bones).slice());
      const skin: Float64Array = place(
        bones,
        poseScratch,
        morphs,
        face,
        offsets.get(key),
      );
      return { skin, placed, morphs };
    };
  }

  // What each expression alone does to the skin.
  const drawn: IUnit[] = [];
  for (const name of expressions) drawn.push(unite([name], pose([name])));
  function unite(names: readonly string[], posed: IPose): IUnit {
    const skin: Float32Array = restF32.slice();
    const movedVertices: number[] = [];
    for (let i: number = 0; i < face.length; ++i) {
      const v: number = face[i]!;
      const o: number = 3 * v;
      const x: number = posed.skin[o]!;
      const y: number = posed.skin[o + 1]!;
      const z: number = posed.skin[o + 2]!;
      skin[o] = x;
      skin[o + 1] = y;
      skin[o + 2] = z;
      if (
        AutoMovieGeometryMath.hypot(
          skin[o]! - rest[o]!,
          skin[o + 1]! - rest[o + 1]!,
          skin[o + 2]! - rest[o + 2]!,
        ) > leastShift
      )
        movedVertices.push(v);
    }
    const faces: Int32Array = opening.facesOf(movedVertices);
    const faceBits: Uint32Array = new Uint32Array(wordCount);
    for (let i: number = 0; i < faces.length; ++i) {
      const t: number = faces[i]!;
      faceBits[t >>> 5] = faceBits[t >>> 5]! | (1 << (t & 31));
    }
    const minFace: number = faces.length > 0 ? faces[0]! : -1;
    const maxFace: number = faces.length > 0 ? faces[faces.length - 1]! : -1;
    return {
      names,
      skin,
      placed: posed.placed,
      faces,
      faceBits,
      minFace,
      maxFace,
    };
  }
  const correctives: IAutoMovieMeshMorphTarget[] = [];
  const across: Map<IUnit, IUnit> = new Map();
  const free = independentChannels(poser.rig);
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
    // Each factor drives a target of its own here, so an expression tells which factors it raises.
    const driven: IAutoMovieMeshMorphTarget[] = targets.filter((
      { weight }: IAutoMovieMeshMorphTarget,
    ): boolean =>
      (weight?.factors.length ?? 0) > 1);
    const factors: ReturnType<typeof RigPose.prepareShapeWeights> =
      RigPose.prepareShapeWeights(
        driven.flatMap(({ name, weight }: IAutoMovieMeshMorphTarget) =>
          weight!.factors.map((factor) => ({
            name,
            weight: { factors: [factor] },
          })),
        ),
        poser,
      );
    const raised: Map<IUnit, boolean[]> = new Map();
    const raise = (unit: IUnit): boolean[] => {
      const known: boolean[] | undefined = raised.get(unit);
      if (known) return known;
      const list: boolean[] = factors(unit.placed.posed).map(
        (value: number): boolean => value !== 0,
      );
      raised.set(unit, list);
      return list;
    };
    /** Whether two expressions raise a target that neither raises alone, so that the sum of their poses misses it. */
    const raiseTogether = (a: IUnit, b: IUnit): boolean => {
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
    for (let i: number = 0; i < units.length; ++i) {
      const a: IUnit = units[i]!;
      if (bilateral)
        for (const b of drawn) if (!a.names.includes(b.names[0]!)) visit(a, b);
      for (let j: number = i + 1; j < units.length; ++j) visit(a, units[j]!);
    }

    function visit(a: IUnit, b: IUnit): void {
      if (a.names[0]!.startsWith(JAW) && b.names[0]!.startsWith(JAW)) return;
      const names: string[] = [...a.names, ...b.names];
      // Single poses can be mirror images even when a product activates a
      // target on one side only. Solve on this side's own triangles, with
      // its constraints, inverse skinning and normals.
      const stored: IStored | undefined = solve(a, b, names);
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
      const startWord: number = Math.max(0, a.minFace, b.minFace) >> 5;
      const endWord: number = (Math.min(a.maxFace, b.maxFace) >> 5) + 1;
      if (
        !opening.turnsTogether(parts, a.faceBits, b.faceBits, startWord, endWord, LOOK * leastTurned) &&
        !raiseTogether(a, b)
      )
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
          AutoMovieGeometryMath.hypot(shift[0], shift[1], shift[2]) <=
          leastShift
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
        const rows: Map<number, number> = new Map(
          indices.map((v: number, row: number): [number, number] => [v, row]),
        );
        targets.forEach((
          target: IAutoMovieMeshMorphTarget,
          i: number,
        ): void => {
          const weight: number = morphs[i] ?? 0;
          if (weight === 0 || !target.normals) return;
          for (let from: number = 0; 3 * from < target.positions.length; ++from) {
            const row: number | undefined = rows.get(target.indices ? target.indices[from]! : from);
            if (row === undefined) continue;
            for (let axis: number = 0; axis < 3; ++axis)
              normals[3 * row + axis]! -= weight * target.normals[3 * from + axis]!;
          }
        });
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
    if (!across.has(unit) || !unit.names.every((name) => free.has(name)))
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
      if (across.get(other) === unit || face.every((v: number): boolean => {
        const [from, to]: [number, number] = [3 * v, 3 * partners[v]!];
        return to >= 0 && Math.abs(unit.skin[from]! - other.skin[to]!) <= leastShift &&
          Math.abs(unit.skin[from + 1]! - other.skin[to + 1]!) <= leastShift &&
          Math.abs(unit.skin[from + 2]! + other.skin[to + 2]!) <= leastShift;
      })) across.set(unit, other);
    }
  }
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
  if (
    a.faces.length === 0 ||
    b.faces.length === 0 ||
    a.maxFace < b.minFace ||
    b.maxFace < a.minFace
  )
    return EMPTY_INT32;
  const [small, large]: [IUnit, IUnit] =
    a.faces.length <= b.faces.length ? [a, b] : [b, a];
  const bits: Uint32Array = large.faceBits;
  const smallFaces: Int32Array = small.faces;
  const lo: number = Math.max(a.minFace, b.minFace);
  const hi: number = Math.min(a.maxFace, b.maxFace);
  const list: number[] = [];
  for (let i: number = 0; i < smallFaces.length; ++i) {
    const t: number = smallFaces[i]!;
    if (t < lo) continue;
    if (t > hi) break;
    if ((bits[t >>> 5]! & (1 << (t & 31))) !== 0) list.push(t);
  }
  return list.length === 0 ? EMPTY_INT32 : Int32Array.from(list);
}

/** One expression, or both halves of one, with the skin under it alone. */
interface IUnit {
  names: readonly string[];
  skin: ArrayLike<number>;
  placed: IHumanPlacedRig;

  /** The judged triangles that it moves, in ascending order. */
  faces: Int32Array;
  /** Packed membership bitset indexed by triangle ordinal. */
  faceBits: Uint32Array;
  /** First moved triangle index, or -1 if empty. */
  minFace: number;
  /** Last moved triangle index, or -1 if empty. */
  maxFace: number;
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
