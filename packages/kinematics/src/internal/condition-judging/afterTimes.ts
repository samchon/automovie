import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";

/** The seconds from a moment on, or none when the moment never comes. */
export function afterTimes(
  { schedule }: Pick<IMeasureContext, "schedule">,
  moment: number,
): readonly IAutoMovieMotionInterval[] {
  const start: number | undefined = schedule.seconds[moment];
  return start !== undefined && start > -Infinity && start < Infinity
    ? [{ start, end: Infinity }]
    : [];
}
