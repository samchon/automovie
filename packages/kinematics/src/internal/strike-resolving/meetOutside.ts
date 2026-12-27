import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import type { ITimed } from "../leg-solving/ITimed";
import type { IOutside } from "../outside-influence/IOutside";
import type { IStrike } from "./IStrike";
import { impactsAt } from "./impactsAt";
import { pushesOfStop } from "./pushesOfStop";
import type { prepareIncoming } from "./prepareIncoming";
import { strikesAt } from "./strikesAt";

/**
 * Add what the declared impacts give to the bodies to what pushes them from outside.
 *
 * Each body gets what it gains itself. Within a group the pushes between its members cancel, and what
 * comes through a relation from something outside of it stays.
 *
 * @param pieces The movement with the speeds of now.
 * @param step The step that works. What an impact misses is told by the step that finishes its last side.
 * @param onRates Lay the outgoing rates before reading any later impact on these curves.
 * @param incoming Earlier impacts whose incoming flight this mass solve has already found.
 */
export function meetOutside(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  outside: IOutside,
  step: number,
  onRates?: (
    second: number,
    changed: ReadonlyMap<number, ReadonlyMap<number, number>>,
  ) => readonly IAutoMovieResolvedPieces[],
  incoming?: ReturnType<typeof prepareIncoming>,
): IOutside {
  const pushes: IOutside.IPush[] = [];
  let current: readonly IAutoMovieResolvedPieces[] = pieces;
  const read = incoming?.read ?? impactsAt;
  for (const [second, strikes] of incoming?.strikes ?? strikesAt(timed)) {
    const found: ReturnType<typeof impactsAt> = read(
      timed,
      current,
      strikes,
    );
    if (lastStep(strikes, second) === step)
      findingsOf(found).forEach((
      finding,
    ) => timed.passes.tell(finding, second));
    if (onRates !== undefined && found.value.changed.size > 0)
      current = onRates(second, found.value.changed);
    for (const gain of found.value.gains)
      pushes.push(...pushesOfStop(gain).map((
      push,
    ) => ({ ...push, body: gain.body, second })));
  }
  if (pushes.length === 0) return outside;
  const { influences } = outside;
  return {
    ...outside,
    influences: {
      ...influences,
      pushes: [...influences.pushes, ...pushes].sort(
        (a, b) => a.second - b.second,
      ),
    },
  };

  /** The last step that works on a side of some strikes at their second. */
  function lastStep(strikes: readonly IStrike[], second: number): number {
    const { steps, schedule: { seconds } } = timed;
    return steps.reduce((last, { stretches }, number) =>
      (stretches.some(({ body, from, to }) => seconds[from]! <= second && second <= seconds[to]! && strikes.some((
        { a, b },
      ) => a.body === body || b.body === body)) ? number : last), -1);
  }
}
