import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import type { Angles } from "../gesture-joints-2/Angles";
import { preparePattern } from "./preparePattern";

/**
 * Add the same gesture deltas directly into one caller-owned joint record.
 * Parameter kind: The current admitted gesture kind.
 * Parameter cycles: Stroke cycles.
 * Parameter extent: Effort extent multiplier.
 * Returns: For the mutable output joint record already copied by the
 * gesture, a stroke share in [0,1] and the transport share in [0,1], the
 * record with the deltas added.
 */
export function prepareAdd(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  cycles: number,
  extent: number,
): (joints: Angles, u: number, envelope: number) => void {
  const pattern: ReturnType<typeof preparePattern> = preparePattern(
    kind,
    cycles,
    extent,
    true,
  );
  return (joints: Angles, u: number, envelope: number): void => {
    pattern(joints, u, envelope);
  };
}
