/** Parts of the way that one answer tells apart. */
const PARTS: number = 1024;

/**
 * The last safe share of a way whose start is safe and whose end is not, to 2^-10 of the way.
 *
 * The answer is a share that was asked and found safe, or 0, and the next 2^-10 is not safe. Where
 * the way leaves safety once, that names one share alone.
 *
 * False position with the Illinois rule guesses the crossing. The probe stays where the bracket
 * left over can still be halved to one part in time, as the projection of the ITP method does, so
 * no field takes more than twelve readings and one that is linear along the way takes two or three.
 *
 * @reference Oliveira and Takahashi 2021, An Enhancement of the Bisection Method Average
 *   Performance Preserving Minmax Optimality
 * @param excessAt How far a share of the way is past the limit; safe at 0 and below. It may jump,
 *   also from negative infinity.
 * @param start Its value at share 0, at most 0.
 * @param end Its value at share 1, above 0.
 */
export function findSafeShare(
  excessAt: (share: number) => number,
  start: number,
  end: number,
): number {
  let safe: number = 0;
  let past: number = PARTS;
  let below: number = start;
  let above: number = end;
  /** Which side the last probe moved: -1 the safe one, 1 the other. */
  let moved: number = 0;
  // The widest bracket that a step may leave; the first two steps are free.
  for (let widest: number = 2 * PARTS; past - safe > 1; widest /= 2) {
    const guess: number = below === -Infinity || above === Infinity
      ? (safe + past) >> 1
      : safe + Math.floor((past - safe) * (below / (below - above)));
    const probe: number = Math.max(
      safe + 1,
      past - widest,
      Math.min(past - 1, safe + widest, guess),
    );
    const excess: number = excessAt(probe / PARTS);
    if (excess <= 0) {
      safe = probe;
      below = excess;
      if (moved < 0) above /= 2;
      moved = -1;
    } else {
      past = probe;
      above = excess;
      if (moved > 0) below /= 2;
      moved = 1;
    }
  }
  return safe / PARTS;
}
