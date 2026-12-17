import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The turns a hand tries about an axis, in its own order: none, then each
 * multiple of a step up to the half turn, the turn toward the hand's own
 * sense before its opposite. A turn about an axis mirrors to the opposite
 * turn about the mirrored axis, so the left hand's sense is the right's
 * negated: listed in one order for both, the left hand tried the mirror of
 * `-step` where the right tries `step`, and of two turns that hold alike the
 * two hands kept turns that are not each other's mirror.
 * Parameter step: The spacing of the turns, degrees, positive and finite.
 * Parameter side: The hand.
 * Returns: The turns, degrees, in `(-180, 180]`.
 * For a step that is not positive, or so fine that the
 * multiples up to the half turn are not a safe integer count.
 */
export function humanFreedomChoiceTurns(
  step: number,
  side: AutoMovieHumanSide,
): number[] {
  const count: number = Math.floor(180 / step);
  if (step <= 0 || !Number.isSafeInteger(count))
    throw new RangeError(
      `A hand's turns need a positive spacing with a safe integer count of turns to the half turn, not ${step} degrees`,
    );
  const sense: number = side === "left" ? -1 : 1;
  const out: number[] = [0];
  for (let i: number = 1; i <= count; i++) {
    const k: number = i * step;

    // A quotient rounded up to a whole count can put its last multiple
    // past the half turn, which the list never holds.
    if (k > 180) break;
    out.push(...(k < 180 ? [sense * k, -sense * k] : [k]));
  }
  return out;
}
