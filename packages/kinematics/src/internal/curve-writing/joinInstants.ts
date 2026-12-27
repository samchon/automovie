import type { AutoMovieCompilerSide } from "@automovie/interface";

import { isOneSecond } from "./isOneSecond";

/**
 * Join the seconds at which a movement may bend where they name one instant.
 *
 * Limbs that are solved each for itself bend at one instant with seconds that differ by rounding,
 * and agree on their speed there only within the tolerance of a solve. Between two such seconds
 * that disagreement would be a rate without bound. So the movement ends at the first of them and
 * goes on at the last one, and what really changes there at once stays a jump.
 *
 * @param seconds Rising, with the begin and the end of the movement. Both stay.
 * @param read Reads the movement at a second, as seen from one side.
 */
export function joinInstants<Value>(
  seconds: readonly number[],
  read: (second: number, side: AutoMovieCompilerSide) => Value,
): { readonly seconds: readonly number[]; readonly read: typeof read } {
  const instants: number[][] = [];
  for (const second of seconds) {
    const instant: number[] | undefined = instants.at(-1);
    if (instant && isOneSecond(instant[0]!, second)) instant.push(second);
    else instants.push([second]);
  }
  // A movement that is no longer than an instant keeps its begin and its end.
  if (instants.length < 2 || instants.length === seconds.length)
    return { seconds, read };
  const kept: readonly number[] = instants.map((instant, index) =>
    (index === instants.length - 1 ? instant.at(-1)! : instant[0]!));
  // A subdivision can land inside an instant even when its two neighbours
  // are distinct. Never sample the discarded side of a jump there.
  const joined = instants.filter((instant) => instant.length > 1);
  const last = instants.at(-1)!;
  return {
    seconds: kept,
    read: (second, side) => {
      let low = 0;
      let high = joined.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (joined[middle]!.at(-1)! < second) low = middle + 1;
        else high = middle;
      }
      const instant = joined[low];
      if (!instant || second < instant[0]!) return read(second, side);
      const edge = instant === last ? instant.at(-1)! : instant[0]!;
      const before = second < edge || (second === edge && side === "left");
      return before ? read(instant[0]!, "left") : read(instant.at(-1)!, "right");
    },
  };
}
