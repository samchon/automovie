import type { IAutoMovieResolvedStatement, IAutoMovieStagedCurve } from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";

/** Rest distance of a hold along the cord on the relation's own clock. */
export function cordDistance(
  { statement, moments, from, to }: IAutoMovieResolvedStatement,
  seconds: Float64Array,
): IAutoMovieStagedCurve | null {
  if (statement.type !== "relation" || !statement.cord) return null;
  const scalar = statement.cord.at;
  const start = seconds[from]!;
  const end = seconds[to]!;
  return AutoMovieKinematicsNumberWriting.write({
    scalar,
    // The keys of the cord come last among the moments of the relation.
    seconds: typeof scalar === "number" ? [] : Array.from(
      moments.subarray(moments.length - scalar.keys.length),
      (moment) => seconds[moment]!,
    ),
    interval: { start, end: start < end ? end : start + 1 },
  });
}
