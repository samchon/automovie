import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import type { GestureJointAngles } from "./GestureJointAngles";
import { preparePattern } from "./preparePattern";

/**
 * Add the same gesture deltas directly into one caller-owned joint record.
 *
 * @param kind The current admitted gesture kind.
 * @param cycles Stroke cycles.
 * @param extent Effort extent multiplier.
 * @returns For the mutable output joint record already copied by the
 * gesture, a stroke share in [0,1] and the transport share in [0,1], the
 * record with the deltas added.
 */
export function prepareAdd(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  cycles: number,
  extent: number,
): (joints: GestureJointAngles, u: number, envelope: number) => void {
  const pattern: ReturnType<typeof preparePattern> = preparePattern(
    kind,
    cycles,
    extent,
    true,
  );
  return (joints: GestureJointAngles, u: number, envelope: number): void => {
    pattern(joints, u, envelope);
  };
}
