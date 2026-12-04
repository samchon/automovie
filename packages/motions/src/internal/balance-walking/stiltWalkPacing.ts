import type { IStiltWalkPacing } from "./IStiltWalkPacing";
import { STILT_WALK_STEP } from "./STILT_WALK_STEP";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STILT_WALK_PERIOD } from "./STILT_WALK_PERIOD";

/**
 * Pace a stilt walk over a way.
 * Parameter length: The way's level length, metres.
 * Parameter hip: The walker's hip height, metres.
 * Parameter asked: The steps asked, if any.
 * Returns: The pacing.
 * When the steps are no whole number.
 */
export function stiltWalkPacing(
  length: number,
  hip: number,
  asked: number | undefined,
): IStiltWalkPacing {
  const step: number = STILT_WALK_STEP * hip;
  const steps: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "steps",
    asked ?? Math.max(2, Math.ceil(length / step) + 1),
  );
  return {
    step,
    steps,
    stride: length / Math.max(1, steps - 1),
    duration: steps * STILT_WALK_PERIOD + STILT_WALK_PERIOD / 2,
  };
}
