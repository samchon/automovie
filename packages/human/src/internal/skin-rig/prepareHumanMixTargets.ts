import {
  AutoMovieGeometryArkitChannels,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  AutoMovieArkitChannel,
  AutoMovieMorphTargetDriverFactor,
  AutoMovieVector3Tuple,
  AutoMovieViseme,
  IAutoMovieBlendshapeChannel,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanMixTargetInput } from "./IHumanMixTargetInput";
import type { IHumanSkinOpening } from "./IHumanSkinOpening";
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
 * smile and a press of both sides fold more than any two halves. Two visemes
 * share one voice and are no pair, nor are two ways of one jaw.
 *
 * The sum of two poses tells which pairs need a look, and only those are posed
 * with the pairs that raise a target neither raises alone.
 * A corrective that leaves more than half of the turned skin is not worth its
 * place. A pair counts from `TURNED` on.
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
  const { mesh, skeleton, restBones, express, follow, resolve, coincident, shape }: IHumanMixTargetInput = input;
  const targets: IAutoMovieMeshMorphTarget[] = [...(mesh.targets ?? [])];
  const opening: IHumanSkinOpening = prepareHumanSkinOpening({
    positions: mesh.positions,
    indices: mesh.indices!,
    coincident,
    seen: input.seen,
    held: input.held,
  });
  const turnBack: ReturnType<typeof prepareHumanSkinTurnBack> = prepareHumanSkinTurnBack(
    mesh,
    restBones,
    skeleton.helpers,
  );
  // Every copy of a welded vertex takes its shift.
  const copies: Map<number, number[]> = new Map();
  coincident.forEach((first: number, v: number): void => {
    const list: number[] | undefined = copies.get(first);
    if (list) list.push(v);
    else copies.set(first, [v]);
  });
  // An expression moves the face alone, so only its vertices are posed.
  const face: Int32Array = Int32Array.from(round([...new Set(input.vertices)]));
  const corrected: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined =
    mesh.skin?.correctives === undefined
      ? undefined
      : AutoMovieGeometrySkinning.prepareSkinOffsets(
          mesh,
          restBones,
          skeleton.helpers,
        );
  // The pose alone decides these offsets, and most expressions share the pose at rest.
  const offsets: Map<string, Float64Array> = new Map();
  let pose: (names: readonly string[]) => IPose = prepare();

  /** The posing of the skin under every target there is so far. */
  function prepare(): (names: readonly string[]) => IPose {
    const place: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        { ...mesh, targets },
        restBones,
        skeleton.helpers,
      );
    const drive: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(targets);
    return (names: readonly string[]): IPose => {
      const blendshapes: IAutoMovieBlendshapeChannel[] = [];
      const visemes: IAutoMovieHumanVisemeWeights = {};
      for (const name of names)
        if (name.startsWith(VISEME))
          visemes[name.slice(VISEME.length) as AutoMovieViseme] = 1;
        else blendshapes.push({ channel: name as AutoMovieArkitChannel, weight: 1 });
      const { sample, weights } = express(
        {
          pose: { skeleton: skeleton.id, root: null, joints: [] },
          expression: { preset: "neutral", intensity: 0, blendshapes },
        },
        visemes,
      );
      const placed: IAutoMoviePose = follow(sample.pose);
      const bones: readonly IAutoMovieResolvedBone[] = resolve(placed);
      const morphs: (number | undefined)[] = drive(placed, (
        name: string,
      ): number | undefined => weights.get(name)).slice();
      targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
        if (!target.driver && weights.has(target.name))
          morphs[i] = weights.get(target.name);
      });
      const key: string = JSON.stringify([placed.joints, placed.helpers]);
      if (corrected && !offsets.has(key))
        offsets.set(key, corrected(bones, placed.helpers).slice());
      const skin: Float64Array = place(
        bones,
        Float64Array.from(mesh.positions),
        morphs,
        placed.helpers,
        face,
        offsets.get(key),
      );
      return { skin, bones, placed, morphs, weights };
    };
  }

  // What each expression alone does to the skin.
  const rest: ArrayLike<number> = mesh.positions;
  const drawn: IUnit[] = [];
  const spoken: ReadonlySet<string> = new Set([
    ...targets.filter(({ driver }: IAutoMovieMeshMorphTarget): boolean => !driver).map((
      { name },
    ) => name),
    ...input.channels,
  ]);
  for (
    const name of
    [...spoken].sort((a: string, b: string): number =>
      a < b ? -1 : a > b ? 1 : 0,
    )
  ) {
    if (
      !name.startsWith(VISEME) &&
      !AutoMovieGeometryArkitChannels.has(name as AutoMovieArkitChannel)
    )
      continue;
    drawn.push(unite([name], pose([name])));
  }
  function unite(names: readonly string[], posed: IPose): IUnit {
    const skin: Float32Array = Float32Array.from(posed.skin);
    const moved: Uint8Array = new Uint8Array(coincident.length);
    for (let v: number = 0; v < moved.length; ++v)
      if (Math.hypot(
        skin[3 * v]! - rest[3 * v]!, skin[3 * v + 1]! - rest[3 * v + 1]!, skin[3 * v + 2]! - rest[3 * v + 2]!,
      ) > SIGNIFICANT_SHIFT) moved[coincident[v]!] = 1;
    return {
      names,
      skin,
      placed: posed.placed,
      weights: posed.weights,
      faces: opening.faces(moved),
    };
  }
  const correctives: IAutoMovieMeshMorphTarget[] = [];
  correct(
    drawn.flatMap((a: IUnit, i: number): [IUnit, IUnit][] =>
      drawn.slice(i + 1).map((b: IUnit): [IUnit, IUnit] => [a, b]),
    ),
  );
  // The halves with their own correctives serve the wholes.
  const whole: IUnit[] = drawn.flatMap(({ names: [left] }: IUnit): IUnit[] => {
    const right: IUnit | undefined = left!.endsWith("Left")
      ? drawn.find(
          ({ names: [name] }: IUnit): boolean => name === left!.replace(/Left$/, "Right"),
        )
      : undefined;
    if (!right || SIDEWAYS.test(left!)) return [];
    const names: string[] = [left!, right.names[0]!];
    return [unite(names, pose(names))];
  });
  correct(whole.flatMap((a: IUnit, i: number): [IUnit, IUnit][] => [
    ...drawn.filter(({ names: [name] }: IUnit): boolean => !a.names.includes(name!)).map((
      b: IUnit,
    ): [IUnit, IUnit] => [a, b]),
    ...whole.slice(i + 1).map((b: IUnit): [IUnit, IUnit] => [a, b]),
  ]));
  return correctives;

  /** Some vertices with their neighbours, whose shade changes too. */
  function round(moved: readonly number[]): number[] {
    const own: Set<number> = new Set(moved);
    const ring: Set<number> = new Set();
    for (let t: number = 0; t < mesh.indices!.length; t += 3) {
      const three: number[] = [
        mesh.indices![t]!,
        mesh.indices![t + 1]!,
        mesh.indices![t + 2]!,
      ];
      if (three.some((v: number): boolean => own.has(v)))
        for (const v of three) ring.add(v);
    }
    return [...ring];
  }

  function correct(pairs: readonly (readonly [IUnit, IUnit])[]): void {
    const added: IAutoMovieMeshMorphTarget[] = [];
    // Each factor drives a target of its own here, so an expression tells which factors it raises.
    const driven: IAutoMovieMeshMorphTarget[] = targets.filter((
      { driver }: IAutoMovieMeshMorphTarget,
    ): boolean =>
      (driver?.factors.length ?? 0) > 1);
    const factors: ReturnType<typeof AutoMovieGeometrySkinning.prepareMorphTargetWeights> =
      AutoMovieGeometrySkinning.prepareMorphTargetWeights(driven.flatMap((
        target: IAutoMovieMeshMorphTarget,
      ) =>
        target.driver!.factors.map((
          factor: AutoMovieMorphTargetDriverFactor,
        ): IAutoMovieMeshMorphTarget =>
          ({ ...target, driver: { factors: [factor] } }))));
    const raised: Map<IUnit, boolean[]> = new Map();
    const raise = (unit: IUnit): boolean[] => {
      const known: boolean[] | undefined = raised.get(unit);
      if (known) return known;
      const list: boolean[] = Array.from(
        factors(unit.placed, (name: string): number | undefined =>
          unit.weights.get(name),
        ),
        (value: number | undefined): boolean => value !== undefined && value !== 0,
      );
      raised.set(unit, list);
      return list;
    };
    /** Whether two expressions raise a target that neither raises alone, so that the sum of their poses misses it. */
    const raiseTogether = (a: IUnit, b: IUnit): boolean => {
      const [first, second]: [boolean[], boolean[]] = [raise(a), raise(b)];
      let at: number = 0;
      return driven.some(({ driver }: IAutoMovieMeshMorphTarget): boolean => {
        let [one, other, both]: [boolean, boolean, boolean] = [true, true, true];
        for (let k: number = 0; k < driver!.factors.length; ++k, ++at) {
          one &&= first[at]!;
          other &&= second[at]!;
          both &&= first[at]! || second[at]!;
        }
        return both && !one && !other;
      });
    };
    for (const [a, b] of pairs) {
      if (
        [VISEME, JAW].some((kind: string): boolean => a.names[0]!.startsWith(kind) && b.names[0]!.startsWith(kind))
      )
        continue;
      const both: Int32Array = common(a.faces, b.faces);
      const parts: IHumanSkinOpening.IPair = [a.skin, b.skin];
      if (opening.turned(null, parts, both) < LOOK && !raiseTogether(a, b))
        continue;
      const names: string[] = [...a.names, ...b.names];
      const { skin, bones, placed, morphs }: IPose = pose(names);
      const before: number = opening.turned(skin, parts, both);
      if (before < TURNED) continue;
      const shifts: Map<number, AutoMovieVector3Tuple> = opening.open(
        skin,
        parts,
        both,
      );
      const opened: Float64Array = Float64Array.from(skin);
      const moved: number[] = [];
      for (const [first, shift] of shifts) {
        if (Math.hypot(...shift) <= SIGNIFICANT_SHIFT) continue;
        for (const v of copies.get(first)!) {
          moved.push(v);
          for (let axis: number = 0; axis < 3; ++axis)
            opened[3 * v +
            axis]! += shift[axis]!;
        }
      }
      if (
        moved.length === 0 ||
        opening.turned(opened, parts, both) > before / 2
      )
        continue;
      const back: ReturnType<typeof turnBack> = turnBack(
        bones,
        placed.helpers,
        round(moved),
      );
      const stored: Float64Array = new Float64Array(3 * coincident.length);
      const turned: number[] = [0, 0, 0];
      for (const v of moved) {
        back(v, shifts.get(coincident[v]!)!, turned);
        stored.set(turned, 3 * v);
      }
      const { indices, positions, normals }: ReturnType<IHumanMixTargetInput["shape"]> = shape(
        stored,
        moved.sort((p: number, q: number): number => p - q),
        {
          at: (v: number, out: number[]): void => {
            for (let axis: number = 0; axis < 3; ++axis)
              out[axis] = opened[3 * v + axis]!;
          },
          back,
        },
      );
      // The other targets shade their part of the mixture already.
      const rows: Map<number, number> = new Map(
        indices.map((v: number, row: number): [number, number] => [v, row]),
      );
      targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
        const weight: number = morphs[i] ?? 0;
        if (weight === 0 || !target.normals) return;
        for (let from: number = 0; 3 * from < target.positions.length; ++from) {
          const row: number | undefined = rows.get(target.indices ? target.indices[from]! : from);
          if (row === undefined) continue;
          for (let axis: number = 0; axis < 3; ++axis)
            normals[3 * row + axis]! -= weight * target.normals[3 * from + axis]!;
        }
      });
      added.push({
        // The lips' contact may already have a target of its own for the same pair.
        name: `${names.join("_")}_opening`, indices, positions, normals,
        driver: { factors: names.map(weighHumanExpression) },
      });
    }
    if (added.length === 0) return;
    correctives.push(...added);
    targets.push(...added);
    pose = prepare();
  }
}

/** The numbers in both of two ascending lists. */
function common(a: Int32Array, b: Int32Array): Int32Array {
  const list: number[] = [];
  for (let i: number = 0, k: number = 0; i < a.length && k < b.length; )
    if (a[i] === b[k]) {
      list.push(a[i]!);
      ++i;
      ++k;
    } else if (a[i]! < b[k]!) ++i;
    else ++k;
  return Int32Array.from(list);
}

/** One expression, or both halves of one, with the skin under it alone. */
interface IUnit {
  names: readonly string[];
  skin: ArrayLike<number>;
  placed: IPose["placed"];
  weights: IPose["weights"];

  /** The judged triangles that it moves. */
  faces: Int32Array;
}

interface IPose {
  skin: Float64Array;
  bones: readonly IAutoMovieResolvedBone[];
  placed: IAutoMoviePose;
  morphs: readonly (number | undefined)[];

  /** What the expression gives the undriven targets. */
  weights: ReturnType<IHumanMixTargetInput["express"]>["weights"];
}

/** Prefix of the visemes' targets. */
const VISEME: string = "viseme_";

/** Prefix of the channels that move the jaw. */
const JAW: string = "jaw";

/** Channels that move the whole jaw or mouth to the left. They are no left half. */
const SIDEWAYS: RegExp = /^(jaw|mouth)Left$/;

/** Area that a pair turns over before it is corrected, square metres. */
const TURNED: number = 1e-6;

/** Area of the plain sum of two poses from which their mixture is posed, square metres. */
const LOOK: number = 3e-7;

/**
 * MPFB2 drops shifts below `SIGNIFICANT_SHIFT_MINIMUM`, 0.0001 HM08 units,
 * 1e-5 m (mpfb2 d9648f3, `src/mpfb/services/faceservice.py`).
 */
const SIGNIFICANT_SHIFT: number = 1e-5;
