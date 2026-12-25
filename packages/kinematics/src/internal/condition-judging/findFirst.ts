import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { IJudgedWindow } from "./IJudgedWindow";
import type { ILeafPart } from "./ILeafPart";
import { answerMiss } from "./answerMiss";
import { walkMisses } from "./walkMisses";

/**
 * Find the first second at which a predicate becomes true.
 *
 * Time is passed over only where the predicate is proven false, so a touch that comes and
 * goes between two looks is found. The first true window is true with the tolerance. In it
 * the first second is sought at which nothing is missing at all, and the last second before
 * it is returned at which at most a quarter of the tolerance is missing. So it is never late.
 * Where the predicate only comes near, that quarter is counted from its least miss.
 *
 * Time before it that is open is passed over, since a movement has to go on from some second.
 * Then the second is the first certain one, and whoever asks tells which time is open.
 *
 * @param windows The whole time that is asked for.
 * @param combine Gives the miss of the whole that is certain. A leaf that is open has to count as
 *   false in it, since a least miss of 0 over all open time would let every part be halved.
 * @returns `null` when it is true for certain at no second.
 */
export function findFirst(
  windows: readonly IJudgedWindow[],
  leaves: readonly IJudgedLeaf[],
  combine: (parts: readonly (ILeafPart | null)[]) => IEnclosed,
  shortest: number,
): number | null {
  const answers: readonly (boolean | null)[] = windows.map(({ miss }) =>
    answerMiss(miss),
  );
  const from: number = answers.indexOf(true);
  if (from < 0) return null;
  if (from === 0) return windows[0]!.interval.start;
  const behind: number = answers.findIndex(
    (one, index) => index > from && one !== true,
  );
  // A short window beside it may be called false only because its answer changes in it.
  let begin: number = from;
  while (
    begin > 0 &&
    windows[begin -
    1]!.interval.end - windows[begin -
    1]!.interval.start <= shortest
  )
    --begin;
  const spans: readonly IAutoMovieMotionInterval[] = windows.slice(begin, behind < 0 ? undefined : behind).map(
    ({ interval }) => interval,
  );
  const before: readonly (ILeafPart | null)[] | null = windows[begin -
    1]?.parts ??
    null;
  // Call-local memo keyed by exact (start, end) and preceding `known` reference so passes 2-3 reuse pass 1 enclosures.
  const memo: Map<
    number,
    Map<
      number,
      {
        readonly known: readonly (ILeafPart | null)[] | null;
        readonly parts: readonly (ILeafPart | null)[];
      }
    >
  > = new Map();
  const walk = (
    look: (
      miss: IEnclosed,
      interval: IAutoMovieMotionInterval,
    ) => "halve" | "go" | "stop",
  ): void =>
    walkMisses<readonly (ILeafPart | null)[]>(
      spans,
      before,
      (start, end, known) => {
        let byEnd = memo.get(start);
        const cached = byEnd?.get(end);
        if (cached !== undefined && cached.known === known) return cached.parts;
        const parts: readonly (ILeafPart | null)[] = leaves.map((leaf, index) =>
          leaf.enclose(start, end, known?.[index] ?? null),
        );
        if (byEnd === undefined) {
          byEnd = new Map();
          memo.set(start, byEnd);
        }
        byEnd.set(end, { known, parts });
        return parts;
      },
      (parts, interval) => look(combine(parts), interval),
    );

  let least: number = Infinity;
  let found: number | null = null;
  let firstInteriorZero: number | null = null;
  walk((miss, { start, end }) => {
    least = Math.min(least, miss.first, miss.last);
    if (miss.least > 0) return "go";
    if (miss.first === 0) {
      found = start;
      return "stop";
    }
    const middle: number = start + (end - start) / 2;
    const canHalve: boolean = middle > start && middle < end;
    if (end - start > shortest && canHalve) return "halve";
    if (miss.last > 0) {
      if (firstInteriorZero === null) firstInteriorZero = start;
      return "go";
    }
    if (miss.first > 0.25 && canHalve) return "halve";
    found = start;
    return "stop";
  });
  if (found !== null)
    return firstInteriorZero !== null && firstInteriorZero < found
      ? firstInteriorZero
      : found;
  if (firstInteriorZero !== null) return firstInteriorZero;

  walk((miss, { start, end }) => {
    least = Math.min(least, miss.first, miss.last);
    return miss.least >= least - 0.25 || end - start <= shortest
      ? "go"
      : "halve";
  });
  const enough: number = Math.min(1, least + 0.25);
  walk((miss, { start, end }) => {
    if (miss.least > enough) return "go";
    if (miss.first > enough && end - start > shortest) return "halve";
    if (miss.first > enough && miss.last > enough) return "go";
    found = start;
    return "stop";
  });
  return found;
}
