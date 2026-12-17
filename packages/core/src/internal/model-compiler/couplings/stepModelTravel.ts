/**
 * The travels a table's rows stand at: both ends of a range and every multiple
 * of the step between them.
 *
 * @throws {Error} If the step is not positive and finite.
 */
export function stepModelTravel(
  [least, most]: readonly [least: number, most: number],
  step: number,
): number[] {
  if (!(step > 0 && step < Infinity))
    throw new Error(`its table cannot step by ${step}`);
  const travels: number[] = [least];
  for (let k: number = Math.floor(least / step) + 1; k * step < most; ++k)
    travels.push(k * step);
  travels.push(most);
  return travels;
}
