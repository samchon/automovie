import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { sameAddress } from "./sameAddress";

/**
 * Tell the number of the statement that has an address, or -1 where the staging has none.
 *
 * Every relation of a motion asks for its own. Statements are gathered by their last name at the
 * first question, so each one compares its address only with the passes and namesakes of its own.
 */
export function prepareStatementNumbers(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
): (address: IAutoMovieStagingAddress) => number {
  let named: Map<string | undefined, number[]> | undefined;
  return (address) => {
    if (named === undefined) {
      named = new Map();
      for (const [number, { address: { path } }] of statements.entries()) {
        const name: string | undefined = path[path.length - 1];
        const own: number[] | undefined = named.get(name);
        if (own === undefined) named.set(name, [number]);
        else own.push(number);
      }
    }
    return named.get(address.path[address.path.length - 1])?.find((number) =>
      sameAddress(statements[number]!.address, address),
    ) ?? -1;
  };
}
