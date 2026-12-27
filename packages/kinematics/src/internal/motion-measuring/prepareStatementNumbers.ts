import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/**
 * Tell the number of the statement that has an address, or -1 where the staging has none.
 *
 * Index full paths and passes once, keeping the first occurrence even for names shared by every pass. Statements are gathered by their last name at the
 * first question, so each one compares its address only with the passes and namesakes of its own.
 */
export function prepareStatementNumbers(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
): (address: IAutoMovieStagingAddress) => number {
  let named: Map<string, number> | undefined;
  return (address) => {
    if (named === undefined) {
      named = new Map();
      for (const [number, one] of statements.entries()) {
        const key = addressKey(one.address);
        if (!named.has(key)) named.set(key, number);
      }
    }
    return named.get(addressKey(address)) ?? -1;
  };
}
