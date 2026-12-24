import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import { sayAddress } from "./sayAddress";

/** A moment as a finding names it. */
export function sayMoment(
  moments: readonly IAutoMovieResolvedMoment[],
  index: number,
): string {
  if (index === 0) return "the begin of the staging";
  if (index === 1) return "the end of the staging";
  const { statement, side }: IAutoMovieResolvedMoment = moments[index];
  if (statement === null) return `moment ${index}`;
  return side === "at"
    ? sayAddress(statement)
    : `the ${side} of ${sayAddress(statement)}`;
}
