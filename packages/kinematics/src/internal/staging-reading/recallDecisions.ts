import type {
  IAutoMovieResolvedCycle,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { IReadingDecisions } from "./IReadingDecisions";
import { addressKey } from "./addressKey";
import { isInside } from "./isInside";

/**
 * Find what was decided when a staging was read, by the addresses of what it then held.
 *
 * A taken group owns a statement or a moment, or it changed nothing. The begin of each pass
 * after the first one is a moment with the number of that pass, and the last of them ends
 * the last pass.
 */
export function recallDecisions(
  { statements, moments, cycles }: IAutoMovieResolvedStaging,
): IReadingDecisions {
  const held: ReadonlyMap<string, IAutoMovieStagingAddress> = new Map([
    ...statements.map(({ address }): IAutoMovieStagingAddress => address),
    ...moments.flatMap(({ statement }): readonly IAutoMovieStagingAddress[] => (statement === null ? [] : [statement])),
  ].map((address) => [addressKey(address), address]));
  const open: ReadonlyMap<string, IAutoMovieResolvedCycle> = new Map(
    cycles.map((cycle) => [addressKey(cycle.address), cycle]),
  );
  return {
    groups: (
      { path, passes }: IAutoMovieStagingAddress,
      ids: readonly string[],
    ): readonly number[] | null => {
      const taken: number = ids.findIndex((id: string): boolean =>
        Array.from(held.values()).some((address): boolean => isInside(address, { path: [...path, id], passes })));
      return taken < 0 ? null : [taken];
    },
    ran: (cycle: IAutoMovieStagingAddress, beside: boolean): number | null => {
      if (open.has(addressKey(cycle))) return null;
      const begun: number = Array.from(held.values()).reduce((
        last: number,
        address,
      ): number =>
        (isInside(address, cycle) ? Math.max(last, address.passes[cycle.passes.length] ?? 0) : last), 0);
      return Math.max(0, beside ? begun - 1 : begun);
    },
    needed: (cycle: IAutoMovieStagingAddress): number | null => open.get(addressKey(cycle))?.passes ?? null,
  };
}
