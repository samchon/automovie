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
  if (instants.length < 2 || instants.length === seconds.length) return { seconds, read };
  const kept: readonly number[] = instants.map((instant, index) =>
    (index === instants.length - 1 ? instant.at(-1)! : instant[0]!));
  const joined: ReadonlyMap<number, readonly number[]> = new Map(kept.map((second, index) => [second, instants[index]!]));
  return {
    seconds: kept,
    read: (second, side) => {
      const instant: readonly number[] | undefined = joined.get(second);
      return read(instant ? instant.at(side === "left" ? 0 : -1)! : second, side);
    },
  };
}
