/**
 * The trapezoid rule over the cell of a sample, from half the spacing below it to half
 * the spacing above: offsets from the sample and their weights, all positive.
 */
export function sweepTentWeights(
  below: number,
  above: number,
): Array<[number, number]> {
  if (below < 0 || above < 0)
    throw new Error("sweep cell must be nonnegative");
  const total: number = below + above;
  if (total === 0) return [[0, 1]];
  const left: number = below / total / 2,
    right: number = above / total / 2;
  if (
    (below > 0 && (left === 0 || below / 2 === 0)) ||
    (above > 0 && (right === 0 || above / 2 === 0))
  )
    throw new Error("sweep cell weight is not representable");
  return [
    [-below / 2, left],
    [0, 0.5],
    [above / 2, right],
  ].filter((entry: number[]): entry is [number, number] => entry[1]! > 0);
}
