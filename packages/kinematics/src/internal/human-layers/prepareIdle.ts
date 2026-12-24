import {
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanLayerIdle,
  IAutoMovieMotionInterval,
  IAutoMovieRandom,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import type { IStep } from "./IStep";
import { gazeSteps } from "./gazeSteps";
import { layerShare } from "./layerShare";
import { prepareSteps } from "./prepareSteps";

/**
 * The seconds one movement takes. Duarte and Zatsiorsky 1999, Motor Control
 * 3:12 part the unrest of a standing person into slow drifts, fast shifts to
 * another place and fast fidgets that come back. A drift lasts until the next
 * one. The seconds of the others are authored.
 */
const SHIFT_SECONDS: readonly [number, number] = [1, 2];
const TURN_SECONDS: readonly [number, number] = [0.5, 1.2];
const FINGER_SECONDS: readonly [number, number] = [0.3, 0.7];

/** The seconds a gaze that nothing leads stays on one point. Authored. */
const GAZE_PAUSE: readonly [number, number] = [0.8, 3];

/**
 * How far the pelvis drops on the unloaded side at the greatest shift, degrees.
 * Authored: no study found gives the list of a relaxed stand. A shift goes at
 * least half as far, so the pelvis of a person at rest lists by 1.5 to 3 degrees.
 */
const LIST: number = 3;

const { share: eased } = Sampling.prepareMinimumJerk();

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;

/**
 * The bend of the end joint of a finger against its middle one, which the same
 * tendon pulls: Rijpkema and Girard 1991, Comput. Graph. 25(4):339.
 */
const END_JOINT: number = 2 / 3;

/** Prepare the unrest of a performer who stays where they are. */
export function prepareIdle(
  { performer, seed, span, interval }: prepareIdle.IProps,
): IAutoMovieResult<IHumanLayer, Registry.IRelative<string>, null> {
  const { index, layer: { sway, weightShift, headDrift, fingers, allowGazeDrift }, start, end, fade } = span;
  if (seed === undefined)
    return motionFailure("motion.layer", "reference", performer, "a performer with a declared seed",
      `The unrest of ${performer} is drawn, and the performer has no seed.`, ["performers", performer, "seed"]);
  // It starts at rest, so only its end can cut it off.
  if (fade === 0 && end < interval.end)
    return motionFailure("motion.layer", "timing", fade, "a fade at an edge inside the film",
      `The unrest of ${performer} would step out while the film runs.`, ["performers", performer, "layers", index]);
  const random: IAutoMovieRandom = Random.createRandom(
    Random.deriveSeed(String(seed), performer, "idle", String(index)),
  );

  /**
   * Draw movements, `rate` a minute on average, each from the last goal to the
   * next. Without `seconds` one lasts until the next begins.
   */
  function draw(
    channel: string,
    rate: number,
    seconds: readonly [number, number] | null,
    goal: (i: number, draws: IAutoMovieRandom) => number,
  ): readonly IStep[] {
    const clock: IAutoMovieRandom = random.stream(channel, "clock");
    const draws: IAutoMovieRandom = random.stream(channel, "goal");
    const steps: IStep[] = [];
    let value: number = 0;
    // The time between two of them lies evenly between half and one and a half times the mean.
    for (let i = 0, at = start; at < end; ++i) {
      const gap: number = 60 / rate * (0.5 + clock.float(2 * i));
      const next: number = goal(i, draws);
      const taken: number = seconds
        ? Math.min(
            gap,
            seconds[0] + (seconds[1] - seconds[0]) * clock.float(2 * i + 1),
          )
        : gap;
      steps.push({
        start: at + gap - taken,
        end: at + gap,
        change: next - value,
      });
      value = next;
      at += gap;
    }
    return steps;
  }
  /** Goals on alternate sides, each between half of the greatest size and all of it. */
  function aside(
    size: number,
    first: number,
  ): (
    i: number,
    draws: IAutoMovieRandom,
  ) => number {
    return (i, draws) => (i % 2 === 0 ? first : -first) *
      size *
      (0.5 +
      0.5 * draws.float(i));
  }
  function side(channel: string): number {
    return random.stream(channel, "side").float(0) < 0.5 ? -1 : 1;
  }

  const forward: readonly IStep[] = sway?.forward
    ? draw("forward", 2 * sway.rate, null, aside(sway.forward, side("forward")))
    : [];
  const sideways: readonly IStep[] = sway?.sideways
    ? draw(
        "sideways",
        2 * sway.rate,
        null,
        aside(sway.sideways, side("sideways")),
      )
    : [];
  const load: readonly IStep[] = weightShift
    ? draw(
        "weight",
        weightShift.rate,
        SHIFT_SECONDS,
        aside(weightShift.amplitude, side("weight")),
      )
    : [];

  const curves: ICurve[] = [];
  if (headDrift) {
    // One movement of the head turns about all three axes at once.
    const turns: IAutoMovieRandom = random.stream("head", "turn");
    for (
      const [k, axis] of
      (["flexion", "abduction", "twist"] as const).entries()
    ) {
      const steps: readonly IStep[] = draw(
        "head",
        headDrift.rate,
        TURN_SECONDS,
        (i) => {
          const turn: readonly number[] = [0, 1, 2].map(
            (j) => 2 * turns.float(3 * i + j) - 1,
          );
          return headDrift.amplitude * turn[k]! / Math.max(1, Math.hypot(...turn));
        },
      );
      for (const bone of ["neck", "head"] as const)
        curves.push({ steps, bone, axis, share: 0.5 });
    }
  }
  if (fingers) {
    // Each movement bends one of the eight fingers; the others stay as they are.
    const chosen: IAutoMovieRandom = random.stream("fingers", "chosen");
    for (const [h, hand] of (["left", "right"] as const).entries()) for (
      const [f, finger] of
      FINGERS.entries()
    ) {
      let bent: number = 0;
      const steps: readonly IStep[] = draw("fingers", fingers.rate, FINGER_SECONDS, (
        i,
        draws,
      ) => {
        if (Math.floor(8 * chosen.float(i)) === 4 * h + f)
          bent = fingers.amplitude * (2 * draws.float(i) - 1);
        return bent;
      }).filter(({ change }) => change !== 0);
      for (const phalanx of ["Proximal", "Intermediate"] as const)
        curves.push({ steps, bone: `${hand}${finger}${phalanx}`, axis: "flexion", share: 1 });
      curves.push({
        steps,
        bone: `${hand}${finger}Distal`,
        axis: "flexion",
        share: END_JOINT,
      });
    }
  }
  if (allowGazeDrift !== undefined) {
    const { down, left } = gazeSteps({
      start,
      end,
      reach: [0, allowGazeDrift],
      pause: GAZE_PAUSE,
      random: random.stream("gaze"),
    });
    for (const bone of ["leftEye", "rightEye"] as const)
      curves.push({ steps: down, bone, axis: "flexion", share: 1 }, { steps: left, bone, axis: "twist", share: 1 });
  }

  const bones: readonly Bone[] = [...new Set(curves.map(({ bone }) => bone))];
  const readers = curves.map(({ steps, bone, axis, share }) =>
    ({ slot: bones.indexOf(bone), axis, share, read: prepareSteps(steps) }));
  const ahead: (second: number) => number = prepareSteps(forward);
  const across: (second: number) => number = prepareSteps(sideways);
  const weight: (second: number) => number = prepareSteps(load);
  const keys: Set<number> = new Set([start, end]);
  for (
    const steps of
    [forward, sideways, load, ...curves.map((curve) => curve.steps)]
  )
    for (const step of steps)
      for (const at of [step.start, step.end])
      if (
      at > start &&
      at < end
    )
      keys.add(at);
  return { success: true, value: {
    performer, start, end, yields: true,
    keys: [...keys].sort((a, b) => a - b),
    at: (second) => {
      const shown: number = layerShare(span, second);
      const joints: { bone: Bone; flexion: number; abduction: number; twist: number }[] =
        bones.map((bone) => ({ bone, flexion: 0, abduction: 0, twist: 0 }));
      if (shown > 0)
        for (const { slot, axis, share, read } of readers)
        joints[slot]![axis] += shown * share * read(second);
      const pelvis: IAutoMovieVector3 = { x: shown * across(second), y: 0, z: shown * ahead(second) };
      if (!weightShift) return { joints, pelvis };
      const moved: number = weight(second);
      const part: number = moved / weightShift.amplitude;
      // Every shift ends at least half way out, where the loaded hip alone carries the pelvis.
      // The point it turns about passes from hip to hip in between, so its height has no kink.
      return { joints, pelvis, load: 0.5 + shown * moved, list: { degrees: shown * LIST * part, pivot: eased(part + 0.5) } };
    },
  } };
}

export namespace prepareIdle {
  export interface IProps {
    readonly performer: string;
    readonly seed?: number | string;
    readonly span: ILayerSpan & { readonly layer: Context.IData<IAutoMovieMotionHumanLayerIdle> };
    readonly interval: IAutoMovieMotionInterval;
  }
}

interface ICurve {
  readonly steps: readonly IStep[];
  readonly bone: Bone;
  readonly axis: "flexion" | "abduction" | "twist";

  /** The share of the value the bone takes. */
  readonly share: number;
}
