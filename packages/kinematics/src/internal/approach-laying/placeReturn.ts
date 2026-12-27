import type { ICurveTerm } from "./ICurveTerm";

/**
 * Let a speed run out and come back: rate 1 and value 0 at the begin, rest and value 0 at the end.
 *
 * One cubic does it, so the integral of the squared acceleration is the least that the time allows. It goes
 * out less than a third as far as a run-out that keeps its way, and no other movement has to bring it back.
 *
 * @param room How far it may go out. It takes less than its seconds where it would go farther.
 */
export function placeReturn(
  begin: number,
  seconds: number,
  sizes: Float64Array,
  room: number,
): ICurveTerm {
  const speed: number = Math.max(...sizes.map(Math.abs));
  const taken: number = Math.min(seconds, room / (FARTHEST * speed));
  return {
    times: Float64Array.of(begin, begin + taken),
    coefficients: Float64Array.of(0, 1, -2 / taken, 1 / (taken * taken)),
    sizes,
  };
}

/** Greatest value of `u (1 - u)²`, at a third: how far it goes, as a part of what the speed alone would do. */
const FARTHEST: number = 4 / 27;
