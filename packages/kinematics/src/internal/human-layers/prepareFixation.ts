import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanLayerEyes,
  IAutoMovieMotionInterval,
  IAutoMovieRandom,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { FaceSeen } from "./FaceSeen";
import type { IHumanLayer } from "./IHumanLayer";
import type { ILayerSpan } from "./ILayerSpan";
import type { ILedGaze } from "./ILedGaze";
import type { IStep } from "./IStep";
import { faceSteps } from "./faceSteps";
import { gazeSteps } from "./gazeSteps";
import { layerShare } from "./layerShare";
import { prepareSteps } from "./prepareSteps";

/**
 * How far a fixed gaze drifts, degrees, and how often a drift turns, a second.
 * Authored so that the drift runs between the 51 minutes of arc a second of a
 * held head and the 94 of a free one that Poletti, Aytekin and Rucci 2015, Curr.
 * Biol. 25:3253 measured.
 */
const DRIFT: { readonly reach: number; readonly turns: number } = {
  reach: 0.6,
  turns: 2,
};

/** The angles and the pauses of a look around a place. Authored. */
const INSPECTION: Pick<gazeSteps.IProps, "reach" | "pause"> = {
  reach: [0.5, 2.5],
  pause: [0.4, 1.5],
};

/**
 * How far the layer turns the eyes up or down and to the side from where the
 * action points them, degrees. Authored. Both eyes turn together and one of them
 * always turns towards the nose, the side it has the least room on.
 */
const REACH: readonly [number, number] = [12, 10];

/** Prepare the small movements of a resting gaze, null for eyes that only blink. */
export function prepareFixation(
  { performer, seed, span, led, seen, interval }: prepareFixation.IProps,
): IAutoMovieResult<IHumanLayer | null, Registry.IRelative<string>, null> {
  const { index, layer: { fixationScan: scan }, start, end, fade } = span;
  if (scan === undefined) return { success: true, value: null };
  const path: readonly (string | number)[] = [
    "performers",
    performer,
    "layers",
    index,
  ];
  if (seed === undefined)
    return motionFailure("motion.layer", "reference", performer, "a performer with a declared seed",
      `The resting gaze of ${performer} is drawn, and the performer has no seed.`, ["performers", performer, "seed"]);
  if (fade === 0 && (start > interval.start || end < interval.end))
    return motionFailure("motion.layer", "timing", fade, "a fade at an edge inside the film",
      `The resting gaze of ${performer} would step in or out while the film runs.`, path);

  const key: string = Random.deriveSeed(
    String(seed),
    performer,
    "fixation",
    String(index),
  );
  const drift: (x: number, y: number) => number = Random.createGradientNoise2(
    key,
  );
  const random: IAutoMovieRandom = Random.createRandom(key).stream(
    "inspection",
  );
  const jumps: { readonly down: readonly IStep[]; readonly left: readonly IStep[] } =
    scan === "environment"
      ? gazeSteps({ start, end, ...INSPECTION, random })
      : scan === "faceTriangle"
        ? faceSteps({
            start,
            end,
            led,
            random,
            seen: (watched, second) => seen(performer, watched, second)?.map(reachable) ?? null,
          })
        : { down: [], left: [] };
  const down: (second: number) => number = prepareSteps(jumps.down);
  const left: (second: number) => number = prepareSteps(jumps.left);
  return { success: true, value: {
    performer, start, end, yields: false,
    keys: [start, ...jumps.down.flatMap((step) => [step.start, step.end]), end],
    at: (second) => {
      const shown: number = layerShare(span, second);
      // Halfway between two rows of the noise, which is still along each row.
      const flexion: number = shown * (down(second) + DRIFT.reach * drift(DRIFT.turns * second, 0.5));
      const twist: number = shown * (left(second) + DRIFT.reach * drift(DRIFT.turns * second, 10.5));
      return {
        joints: (["leftEye", "rightEye"] as const).map((bone) => ({ bone, flexion, abduction: 0, twist })),
        pelvis: { x: 0, y: 0, z: 0 },
      };
    },
  } };
}

export namespace prepareFixation {
  export interface IProps {
    readonly performer: string;
    readonly seed?: number | string;
    readonly span: ILayerSpan & { readonly layer: Context.IData<IAutoMovieMotionHumanLayerEyes> };
    readonly led: readonly ILedGaze[];
    readonly seen: FaceSeen;
    readonly interval: IAutoMovieMotionInterval;
  }
}

/** Bring a goal inside the reach along its own direction. The drift takes its share of the way. */
function reachable(goal: readonly [number, number]): readonly [number, number] {
  const share: number = Math.max(
    1,
    ...goal.map((angle, k) => Math.abs(angle) / (REACH[k]! - DRIFT.reach)),
  );
  return [goal[0] / share, goal[1] / share];
}
