import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

import { sayAddress } from "./sayAddress";
import { sayMoment } from "./sayMoment";
import { saySeconds } from "./saySeconds";

/** One bound of a duration as a finding names it: who asks, and what. */
export function sayDuration(
  moments: readonly IAutoMovieResolvedMoment[],
  { statement, limit, from, to, least, most }: IAutoMovieResolvedDuration,
  side: "least" | "most",
): string {
  const who: string = limit !== null
    ? `the limit "${limit.field}" of "${limit.part}" on "${limit.body}"${statement === null ? "" : ` for ${sayAddress(statement)}`}`
    : statement === null
      ? "the staging"
      : sayAddress(statement);
  const bound: string = side === "least"
    ? `at least ${saySeconds(least)}`
    : `at most ${saySeconds(most)}`;
  return `${who} asks for ${bound} from ${sayMoment(moments, from)} to ${sayMoment(moments, to)}`;
}
