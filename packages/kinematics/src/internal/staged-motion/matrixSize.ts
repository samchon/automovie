/** Root of the squared sum of the nine numbers of the matrix of a map, which bounds what it gives a unit vector. */
export function matrixSize(map: Float64Array): number {
  let squares: number = 0;
  for (let at: number = 0; at < 12; ++at)
    if (at % 4 < 3) squares += map[at]! * map[at]!;
  return Math.sqrt(squares);
}
