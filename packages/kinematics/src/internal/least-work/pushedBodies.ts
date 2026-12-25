import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { movingBodies } from "./movingBodies";

/**
 * List the bodies that an influence pushes, and none for any other statement.
 *
 * The frame in whose axes a force is stated, and that of a fluid or a field, are pushed by
 * nothing. A tie pulls at both of its ends and at all that it runs over.
 */
export function pushedBodies(
  { statement, frames, sets }: IAutoMovieResolvedStatement,
): readonly number[] {
  if (statement.type !== "influence") return [];
  switch (statement.law.type) {
    case "force":
    case "impulse":
      return movingBodies(frames[0]!);
    case "tie":
      return frames.flatMap(movingBodies);
    case "field":
    case "fluid":
      return sets.flatMap(({ parts }) => parts.map(({ body }): number => body));
  }
}
