import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import type { IReading } from "./IReading";

/** Add a moment and give its number. */
export function addMoment(
  { moments }: IReading,
  statement: IAutoMovieResolvedMoment["statement"],
  side: IAutoMovieResolvedMoment["side"],
  second: number | null = null,
  between: IAutoMovieResolvedMoment["between"] = null,
): number {
  return moments.push({ statement, side, second, between, shift: 0 }) - 1;
}
