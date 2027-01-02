import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { rigidFrameLink } from "../way-playing/rigidFrameLink";

/** The root whose whole transform this declaration keeps out of a correction. */
export function placedRoot(
  { statement, frames, bodies }: IAutoMovieResolvedStatement,
  seconds?: Float64Array,
  at?: number,
): number | null {
  if (statement.type === "base")
    return statement.correction?.root === false ||
      ((statement.root !== undefined || statement.phasePose?.writesRoot === true) &&
        statement.correction?.root !== true)
      ? bodies[0]!
      : null;
  if (statement.type !== "path" || statement.course.type === "rate" ||
    statement.course.attitude.type === "free") return null;
  const led = rigidFrameLink(frames[0]!, seconds, at);
  return led !== null && led.link === 0 ? led.body : null;
}
