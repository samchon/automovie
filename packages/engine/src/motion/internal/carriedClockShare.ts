/*
 * A reader of the clamped clock ratio both carried quintic terms read, by the
 * seconds since the cut. A positive duration is the terms' domain; an infinite
 * one reads as a cut that never ends.
 */
export function prepareCarriedClockShare(
  duration: number,
  term: "rate" | "acceleration",
): (t: number) => number {
  if (duration <= 0)
    return (): never => {
      throw new Error(`A carried ${term} needs a positive duration`);
    };
  return (t: number): number => Math.min(1, Math.max(0, t / duration));
}
