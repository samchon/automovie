import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { listUnknowns } from "../staging-reading/listUnknowns";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { prepareWays } from "../staging-reading/prepareWays";
import type { ISetReadings } from "./ISetReadings";
import { prepareOrder } from "./prepareOrder";
import { readSet } from "./readSet";

/**
 * Prepare to tell which bodies need each other under any set of statements of one staging.
 *
 * All bodies are open. No second is asked for, so one preparation serves every setting of the
 * times, and each set is read once, however often it holds.
 */
export function prepareSets(
  staging: IAutoMovieResolvedStaging,
  reads: IAutoMovieResolvedReads,
): IPreparedSets {
  const { bodies } = staging;
  const roots: Int32Array = numberUnknowns(staging);
  const fixed: ReadonlySet<number> = new Set<number>(
    bodies.flatMap((body, number: number): readonly number[] => (body.fixed ? [roots[number]!] : [])),
  );
  const open: readonly IAutoMovieResolvedPart.IUnknown[] = listUnknowns(
    roots,
    new Set<number>(
      Array.from({ length: roots[bodies.length]! }, (_, unknown: number): number => unknown)
        .filter((one: number): boolean => !fixed.has(one)),
    ),
  );
  const order: ReturnType<typeof prepareOrder> = prepareOrder(staging, reads);
  const known: Map<string, ISetReadings> = new Map<string, ISetReadings>();
  return {
    roots,
    ways: prepareWays(staging, roots, []),
    read: (active) => {
      const key: string = active.join();
      let answer: ISetReadings | undefined = known.get(key);
      if (answer === undefined) known.set(key, answer = readSet(staging, reads, order, open, active));
      return answer;
    },
  };
}

/** What a staging tells of its bodies without any second. */
interface IPreparedSets {
  /** The numbering of the unknowns, by `numberUnknowns`. */
  readonly roots: Int32Array;

  /** The ways of the staging with each body at its own place. */
  readonly ways: ReturnType<typeof prepareWays>;

  /** Who needs whom while some statements hold together, named by their numbers. */
  readonly read: (active: Int32Array) => ISetReadings;
}
