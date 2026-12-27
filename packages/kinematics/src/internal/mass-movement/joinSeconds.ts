import { sortSeconds } from "./sortSeconds";

/**
 * Sort seconds at which a way begins a new piece, without the pieces that are too short to be read.
 *
 * Two calculations of one change find seconds that differ by rounding. The places at both ends of the piece
 * between them are the same number, so its acceleration would be their last digit over its squared length.
 *
 * @param stated Seconds of the declaration. Each of them stays as it is.
 * @param found Seconds that were calculated. One that is nearer than `fine` to another one is left out.
 * @param near Seconds below which two are one.
 */
export function joinSeconds(
  stated: readonly number[],
  found: readonly number[],
  near: number,
  fine: number,
): readonly number[] {
  const fixed: readonly number[] = sortSeconds(stated, near);
  const joined: number[] = [];
  let next: number = 0;
  for (const second of [...found].sort((a, b) => a - b)) {
    while (next < fixed.length && fixed[next]! <= second)
      joined.push(fixed[next++]!);
    if (
      second - (joined[joined.length -
      1] ??
      -Infinity) > fine &&
      (fixed[next] ??
      Infinity) - second > fine
    )
      joined.push(second);
  }
  return [...joined, ...fixed.slice(next)];
}
