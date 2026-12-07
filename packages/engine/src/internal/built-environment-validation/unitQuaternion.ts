import type {
  IAutoMovieQuaternion,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { UNIT_QUATERNION_EPSILON } from "../validation-diagnostics/UNIT_QUATERNION_EPSILON";

export function unitQuaternion(
  value: IAutoMovieQuaternion,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const norm: number = Math.hypot(value.x, value.y, value.z, value.w);
  if (Math.abs(norm - 1) > UNIT_QUATERNION_EPSILON)
    collector.push(
      "range",
      path,
      `${label} must be a unit quaternion, but its norm was ${norm}`,
      value,
    );
}
