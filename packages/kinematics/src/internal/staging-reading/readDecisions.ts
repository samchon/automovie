import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { IReadingDecisions } from "./IReadingDecisions";
import { addressKey } from "./addressKey";

/**
 * Look up what times and poses have decided.
 *
 * @param needed Passes that open cycles can need, by the text of their addresses. It grows
 *   while the staging is read.
 */
export function readDecisions(
  decided: readonly IAutoMovieResolvedDecision[],
  needed: ReadonlyMap<string, number>,
): IReadingDecisions {
  const known: ReadonlyMap<string, IAutoMovieResolvedDecision> = new Map(
    decided.map((one) => [addressKey(one.address), one]),
  );
  return {
    groups: (choice: IAutoMovieStagingAddress): readonly number[] | null => {
      const one: IAutoMovieResolvedDecision | undefined = known.get(
        addressKey(choice),
      );
      return one?.type === "taken" ? one.groups : null;
    },
    ran: (cycle: IAutoMovieStagingAddress): number | null => {
      const one: IAutoMovieResolvedDecision | undefined = known.get(
        addressKey(cycle),
      );
      return one?.type === "run" ? one.passes : null;
    },
    needed: (cycle: IAutoMovieStagingAddress): number | null => needed.get(addressKey(cycle)) ?? null,
  };
}
