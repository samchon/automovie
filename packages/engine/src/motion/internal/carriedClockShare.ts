/*
 * Read the remaining share of the carry at nonnegative elapsed seconds.
 *
 * An infinite carry keeps its full share. A non-positive duration is refused
 * only on sampling so a prepared but unused carry can be empty.
 */
export function prepareCarriedClockShare(
  duration: number,
  term: "rate" | "acceleration",
): (t: number) => number {
  if (duration <= 0)
    return (): never => {
      throw new Error(`A carried ${term} needs a positive duration`);
    };
  if (duration === Infinity) return (): number => 1;
  return (t: number): number => Math.max(0, (duration - t) / duration);
}
