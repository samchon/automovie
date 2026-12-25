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
  const walk = (
    look: (
      miss: IEnclosed,
      interval: IAutoMovieMotionInterval,
    ) => "halve" | "go" | "stop",
  ): void =>
    walkMisses<readonly (ILeafPart | null)[]>(
      spans,
      before,
      (start, end, known) =>
        leaves.map((leaf, index) =>
          leaf.enclose(start, end, known?.[index] ?? null),
        ),
      (parts, interval) => look(combine(parts), interval),
    );

  // First walk: stop on the first bracket within a quarter of tolerance (<= 0.25),
  // matching the JSDoc contract without chasing exact 0 in multiple passes.
  let least: number = Infinity;
  let found: number | null = null;
  walk((miss, { start, end }) => {
    least = Math.min(least, miss.first, miss.last);
    if (miss.least > 0.25) return "go";
    if (miss.first <= 0.25) {
      found = start;
      return "stop";
    }
    if (end - start > shortest) return "halve";
    if (miss.last > 0.25) return "go";
    found = start;
    return "stop";
  });
  if (found !== null) return found;

  // Fallback only when the predicate never reaches within 0.25 of tolerance:
  // locate its least miss and take the first second within `min(1, least + 0.25)`.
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
