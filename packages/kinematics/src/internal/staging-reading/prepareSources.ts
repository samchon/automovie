import type { IAutoMovieStagingAddress } from "@automovie/interface";

import type { IReading } from "./IReading";
import { addressKey } from "./addressKey";

/**
 * Prepare to list all moments on which the second of a moment can depend: itself, what it was made
 * from, and what its own statement places it after.
 *
 * @param reading A reading that is given no more moments and durations.
 */
export function prepareSources(
  { moments, durations, bases, named }: IReading,
): (moment: number) => ReadonlySet<number> {
  const before: (number[] | undefined)[] = [];
  const keys: Map<IAutoMovieStagingAddress, string> = new Map();
  for (const { from, statement, to } of durations) {
    const owner: IAutoMovieStagingAddress | null = moments[to]!.statement;
    if (owner === null || statement === null) continue;
    if (statement !== owner && keyOf(statement) !== keyOf(owner)) continue;
    const known: number[] | undefined = before[to];
    if (known === undefined) before[to] = [from];
    else known.push(from);
  }
  const listed: Map<number, ReadonlySet<number>> = new Map();
  return (moment) => {
    let found: ReadonlySet<number> | undefined = listed.get(moment);
    if (found === undefined) {
      found = list(moment);
      listed.set(moment, found);
    }
    return found;
  };

  function list(moment: number): ReadonlySet<number> {
    const found: Set<number> = new Set([moment]);
    // A set that grows while it is walked is walked to its end.
    for (const one of found) {
      const { between } = moments[one]!;
      for (
        const source of
        [bases.get(one), named.get(one), between?.from, between?.to, ...(before[one] ?? [])]
      )
        if (source !== undefined) found.add(source);
    }
    return found;
  }

  function keyOf(address: IAutoMovieStagingAddress): string {
    let key: string | undefined = keys.get(address);
    if (key === undefined) {
      key = addressKey(address);
      keys.set(address, key);
    }
    return key;
  }
}
