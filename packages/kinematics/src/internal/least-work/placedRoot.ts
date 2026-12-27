import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** The root whose whole transform this declaration keeps out of a correction. */
export function placedRoot({ statement, frames, bodies }: IAutoMovieResolvedStatement): number | null {
  if (statement.type === "base")
    return statement.correction?.root === false ||
      (statement.root !== undefined && statement.correction?.root !== true)
      ? bodies[0]!
      : null;
  if (statement.type !== "path" || statement.course.type === "rate" ||
    statement.course.attitude.type === "free") return null;
  const led = frames[0]!;
  return led.type === "fixed" && led.body >= 0 && led.link === 0 ? led.body : null;
}
