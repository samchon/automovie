/**
 * Heights of the contact line of the lips at even shares of the half width.
 *
 * The number of samples doubles until every middle between two of them lies on their
 * straight line within the accuracy.
 *
 * @param contact Height at a share from the midline, 0, to the corner, 1.
 * @param accuracy Greatest distance from the line, millimetres.
 */
export function sampleHumanMouthContact(
  contact: (share: number) => number,
  accuracy: number,
): number[] {
  for (let count: number = FEWEST; ; count *= 2) {
    const heights: number[] = Array.from(
      { length: 2 * count + 1 },
      (_: unknown, i: number): number => contact(i / (2 * count)),
    );
    const even: boolean = heights.every((height, i) => i % 2 === 0 ||
      Math.abs(height - (heights[i - 1]! + heights[i + 1]!) / 2) <= accuracy);
    if (even || count >= MOST) return heights.filter((_, i) => i % 2 === 0);
  }
}

/** Parts from which the search begins: a line that bends twice shows in their middles. */
const FEWEST: number = 4;

/** Parts at which a line that keeps breaking is left. */
const MOST: number = 256;
