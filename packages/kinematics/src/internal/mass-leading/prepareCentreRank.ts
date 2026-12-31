import type { AutoMovieStagingRank } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

/** Rank a centre after every stated wish, once for the poses of this declaration. */
export function prepareCentreRank(
  timed: ITimed,
): (balance: AutoMovieStagingRank) => AutoMovieStagingRank {
  let highest: AutoMovieStagingRank | undefined;
  return (balance) => {
    if (highest === undefined) {
      highest = 0;
      for (const { rank } of timed.staging.statements)
        highest = Math.max(highest, rank ?? 0);
    }
    return Math.max(highest, balance) + 1;
  };
}
