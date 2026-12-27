import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { ISpanReach } from "./ISpanReach";
import type { ISpanWork } from "./ISpanWork";
import { relevantCorrections } from "./relevantCorrections";

/**
 * Find the corrections beside a span by the bodies that they move, while the spans of a round are solved.
 *
 * Works on bodies that a span cannot read are not looked at for it.
 *
 * @param works The spans of the round, in their order.
 */
export function prepareCorrections(works: readonly ISpanWork[]): ICorrections {
  const corrections: (readonly IAutoMovieResolvedPieces[])[] = [];
  /** The works that have a correction. */
  const filled: Set<number> = new Set();
  /** The works that have moved a body. One that does not any more is sorted out with its pieces. */
  const movers: Map<number, Set<number>> = new Map();
  const put = (
    number: number,
    own: readonly IAutoMovieResolvedPieces[],
  ): void => {
    corrections[number] = own;
    if (own.length === 0) filled.delete(number);
    else filled.add(number);
    for (const { body } of own) {
      const known: Set<number> | undefined = movers.get(body);
      if (known === undefined) movers.set(body, new Set([number]));
      else known.add(number);
    }
  };
  works.forEach((work, number) => put(number, work.corrections));
  return {
    put,
    beside: (number, between, reachOf) => {
      if (filled.size === (filled.has(number) ? 1 : 0)) return [];
      const others: Set<number> = new Set();
      for (const body of reachOf().bodies)
        movers.get(body)?.forEach((other) => others.add(other));
      others.delete(number);
      return relevantCorrections(
        [...others].sort((a, b) => a - b).flatMap(
          (other) => corrections[other]!,
        ),
        between,
        reachOf,
      );
    },
  };
}

/** The corrections of the spans of one round. */
interface ICorrections {
  /** Take the corrections of a work that was solved. */
  readonly put: (
    number: number,
    corrections: readonly IAutoMovieResolvedPieces[],
  ) => void;

  /**
   * The corrections of all other works that the solve of one can read, in the order of the works.
   *
   * @param between The seconds that are solved between those of its span.
   * @param reachOf What its solve can read. It is asked only where there is another correction.
   */
  readonly beside: (
    number: number,
    between: readonly number[],
    reachOf: () => ISpanReach,
  ) => readonly IAutoMovieResolvedPieces[];
}
