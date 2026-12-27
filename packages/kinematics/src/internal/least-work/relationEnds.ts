import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { movingBodies } from "./movingBodies";

/** The bodies at both ends of a relation. */
export function relationEnds(
  { frames }: Pick<IAutoMovieResolvedStatement, "frames">,
): readonly number[] {
  return frames.slice(0, 2).flatMap(movingBodies);
}
