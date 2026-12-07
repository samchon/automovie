import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import type { GestureJointAngles } from "./GestureJointAngles";
import { preparePattern } from "./preparePattern";

/**
 * The joints a gesture sets directly at a share of the stroke, given its
 * envelope (0 at rest, 1 in the stroke).
 *
 * @param kind The gesture.
 * @param cycles Stroke cycles.
 * @param extent Effort extent multiplier.
 * @returns For a stroke share in [0, 1] and how far into the gesture the body
 * is, in [0, 1], the clinical degrees to add.
 */
export function prepareAt(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  cycles: number,
  extent: number,
): (u: number, envelope: number) => GestureJointAngles {
  const pattern: ReturnType<typeof preparePattern> = preparePattern(
    kind,
    cycles,
    extent,
    false,
  );
  return (u: number, envelope: number): GestureJointAngles => pattern(
    {},
    u,
    envelope,
  );
}
