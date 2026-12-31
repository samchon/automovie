import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Find where something cannot be proved over a span, as far as halving it can tell.
 *
 * The earliest part is asked first, so everything before the answer is proved. One part that stays open at the
 * shortest time ends the search, since the whole is then no proof either.
 *
 * @param cuts Seconds between which one bound can hold, in any order. Those outside of the span count for nothing.
 * @param shortest Seconds below which nothing is halved.
 * @param proves Whether a bound proves it from one second to another.
 * @returns The second from which it is open, or `null` where all of the span is proved.
 */
export function findUnproved(
  { start, end }: IAutoMovieMotionInterval,
  cuts: Iterable<number>,
  shortest: number,
  proves: (from: number, to: number) => boolean,
): number | null {
  const seconds: readonly number[] = [
    ...new Set([start, ...[...cuts].filter((second) => start < second && second < end), end]),
  ].sort((a, b) => a - b);
  // The earliest part lies on top.
  const open: IAutoMovieMotionInterval[] = seconds.slice(1)
    .map((to, index) => ({ start: seconds[index]!, end: to }))
    .reverse();
  let halved: number = 0;
  for (let part = open.pop(); part; part = open.pop()) {
    if (proves(part.start, part.end)) continue;
    const middle: number = part.start + (part.end - part.start) / 2;
    if (
      ++halved > MOST || part.end - part.start <= shortest ||
      middle <= part.start || middle >= part.end
    )
      return part.start;
    open.push({ start: middle, end: part.end }, { start: part.start, end: middle });
  }
  return null;
}

/** Parts that are halved at most, so that a movement that hardly keeps its limit ends as open. */
const MOST: number = 512;
