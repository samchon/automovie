import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { walkLongestStep } from "../locomotion/walkLongestStep";
import { walkWalking } from "../locomotion/walkWalking";
import { HUMAN_TRAVEL_LEAF_WALK_HURRY } from "./HUMAN_TRAVEL_LEAF_WALK_HURRY";
import { HUMAN_TRAVEL_LEAF_WALK_STEP_POWER } from "./HUMAN_TRAVEL_LEAF_WALK_STEP_POWER";
import { HUMAN_TRAVEL_LEAF_WALK_RUN } from "./HUMAN_TRAVEL_LEAF_WALK_RUN";
import { HUMAN_TRAVEL_LEAF_WALK_STRETCH } from "./HUMAN_TRAVEL_LEAF_WALK_STRETCH";
import type { IHumanTravelLeafWalkPaced as IHumanTravelLeafWalkPaced } from "./IHumanTravelLeafWalkPaced";

/**
 * The gait a person walks at a leaf's speed. At or above the normal pace,
 * the normal gait, hurried at most `HURRY`. Slower, the gait of that speed:
 * its steps shortened as the 0.577th power of the speed (`STEP_POWER`, Wu et
 * al. 2019), the normal step at the normal pace; its swing keeping its share
 * of the longer step period until it is `STRETCH` times the normal pace's
 * swing, the rest of each step in double support (Wu et al. 2019: from a
 * person's own speed to 0.1 m/s double support lasted nearly five times
 * longer and single support 1.5 times); and hurried at most to the step
 * period of the walk-to-run transition (Froude 0.5), its footprints its own,
 * shedding its double support first: each phase is hurried no shorter than
 * it lasts at that transition.
 * Parameter body: The walker.
 * Parameter speed: The stance's mean speed while the leaf swings, m/s.
 * Returns: The gait and its hurry.
 */
export function humanTravelLeafWalkGaitFor(body: IAutoMovieMotionHumanBody, speed: number): IHumanTravelLeafWalkPaced {
  const normal: IAutoMovieMotionHumanWalkGait = walkWalking(
    WALK_FROUDE.normal,
  );
  const l: number = body.measure.hipHeight;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const cruise: number = Math.sqrt(normal.froude * g * l);
  if (speed <= 0 || speed >= cruise)
    return {
      gait: normal,
      hurry: HUMAN_TRAVEL_LEAF_WALK_HURRY,
      swingHurry: HUMAN_TRAVEL_LEAF_WALK_HURRY,
      supportHurry: HUMAN_TRAVEL_LEAF_WALK_HURRY,
      period: (normal.step(normal.froude) * l) / cruise,
    };
  // Each gait's step period at a Froude number, seconds: its step over its
  // speed.
  const normalStep: number = normal.step(normal.froude);
  const longestStep: number = walkLongestStep();
  function stepOf(fr: number): number {
    return normalStep * (fr / normal.froude) ** (HUMAN_TRAVEL_LEAF_WALK_STEP_POWER / 2);
  }
  function periodOf(fr: number, step: number): number {
    return (step * l) / Math.sqrt(fr * g * l);
  }
  const froude: number = speed ** 2 / (g * l);
  const period: number = periodOf(froude, stepOf(froude));
  const run: number = periodOf(HUMAN_TRAVEL_LEAF_WALK_RUN, normal.step(HUMAN_TRAVEL_LEAF_WALK_RUN));
  const swing: number = Math.min(
    normal.swing * period,
    HUMAN_TRAVEL_LEAF_WALK_STRETCH *
      normal.swing * periodOf(normal.froude, normalStep),
  );
  return {
    gait: {
      ...normal,
      froude,
      step: (fr: number): number => Math.min(longestStep, stepOf(fr)),
      swing: swing / period,
    },
    // The step period at the walk-to-run transition, its step the normal
    // gait's there, over which the gait's own footprints may be hurried; a
    // hurried step sheds its double support first, each phase at most as
    // short as at that transition, the swing its normal share of the step.
    hurry: period / run,
    swingHurry: swing / (normal.swing * run),
    supportHurry: (period - swing) / ((1 - normal.swing) * run),
    period,
  };
}
