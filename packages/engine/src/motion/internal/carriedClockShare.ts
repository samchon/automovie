/*
 * The clamped clock share both carried quintic terms read. A positive duration
 * is the terms' domain; an infinite one reads as a cut that never ends.
 */
export function carriedClockShare(
  duration: number,
  elapsed: number,
  term: "rate" | "acceleration",
): number {
  if (duration <= 0)
    throw new Error(`A carried ${term} needs a positive duration`);
  return Math.min(1, Math.max(0, elapsed / duration));
}
