/**
 * Bound the size of a polynomial over its whole length by its control numbers.
 *
 * It never leaves their hull, so the bound holds at every place and not only where it is
 * read. Each halving brings the hull four times nearer, and the last number of a half is the
 * polynomial itself.
 *
 * @returns At least the greatest absolute value that it takes.
 * @reference de Casteljau's rule: the first and the last number of each round of averages are
 *   the control numbers of the two halves.
 */
export function boundControls(
  controls: readonly number[],
  halvings: number = HALVINGS,
): number {
  if (halvings === 0)
    return controls.reduce((most, one) => Math.max(most, Math.abs(one)), 0);
  const [first, second]: readonly [number[], number[]] = [[], []];
  let row: readonly number[] = controls;
  while (row.length > 0) {
    first.push(row[0]!);
    second.unshift(row[row.length - 1]!);
    row = row.slice(1).map((next, index) => (row[index]! + next) / 2);
  }
  return Math.max(
    boundControls(first, halvings - 1),
    boundControls(second, halvings - 1),
  );
}

/** How often a polynomial is halved before its control numbers are read. */
const HALVINGS: number = 2;
