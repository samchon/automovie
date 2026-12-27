/**
 * Heights of the contact line of the lips at even shares of the half width.
 *
 * The number of samples doubles until every middle between two of them lies on their
 * straight line within the accuracy.
 *
 * @param contact Height at a share from the midline, 0, to the corner, 1.
 * @param accuracy Greatest distance from the line, millimetres.
 * @param missed Reports the remaining midpoint error at the subdivision limit.
 */
export function sampleHumanMouthContact(
  contact: (share: number) => number,
  accuracy: number,
  missed: (distance: number) => void,
): number[] {
  let heights = Array.from({ length: FEWEST + 1 }, (_, i) =>
    contact(i / FEWEST),
  );
  for (let count = FEWEST;; count *= 2) {
    const finer: number[] = [heights[0]!];
    let error = 0;
    for (let i = 0; i < count; ++i) {
      const middle = contact((2 * i + 1) / (2 * count));
      error =
        Math.max(error, Math.abs(middle - (heights[i]! + heights[i + 1]!) / 2));
      finer.push(middle, heights[i + 1]!);
    }
    if (error <= accuracy) return heights;
    if (count === MOST) {
      missed(error);
      return heights;
    }
    heights = finer;
  }
}

/** Parts from which the search begins: a line that bends twice shows in their middles. */
const FEWEST: number = 4;

/** Parts at which a line that keeps breaking is left. */
const MOST: number = 256;
