import type {
  IAutoMovieTravelMotion,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { FULL_TURN_EPSILON } from "../built-environment-limits/FULL_TURN_EPSILON";
import { length as lengthOwner } from "../vectors/vector3/length";
import { AXIS_EPSILON } from "./AXIS_EPSILON";

export function validateBuiltTravelMotion(
  motion: IAutoMovieTravelMotion,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const length: number = lengthOwner(motion.axis);
  if (length <= AXIS_EPSILON)
    collector.push(
      "range",
      `${path}.axis`,
      `${label} travel axis must have non-zero computed length`,
      motion.axis,
    );
  if (motion.min > 0)
    collector.push(
      "range",
      `${path}.min`,
      `${label} travel is measured from its rest pose, so the lowest value must be <= 0, but was ${motion.min}`,
      motion.min,
    );
  if (motion.max < 0)
    collector.push(
      "range",
      `${path}.max`,
      `${label} travel is measured from its rest pose, so the highest value must be >= 0, but was ${motion.max}`,
      motion.max,
    );
  else if (motion.max <= motion.min)
    collector.push(
      "range",
      `${path}.max`,
      `a movable ${label} needs travel, but its range was [${motion.min}, ${motion.max}]`,
      motion.max,
    );
  else if (
    motion.kind === "revolute" &&
    motion.max - motion.min > 2 * Math.PI + FULL_TURN_EPSILON
  )
    collector.push(
      "range",
      `${path}.max`,
      `a turning ${label} may travel at most a full turn, but its range spanned ${motion.max - motion.min} radians`,
      motion.max,
    );
}
