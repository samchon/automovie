/** Root of the squared sum of the nine numbers of the matrix of a map, which bounds what it gives a unit vector. */
export function matrixSize(map: Float64Array): number {
  const m0: number = map[0]!;
  const m1: number = map[1]!;
  const m2: number = map[2]!;
  const m4: number = map[4]!;
  const m5: number = map[5]!;
  const m6: number = map[6]!;
  const m8: number = map[8]!;
  const m9: number = map[9]!;
  const m10: number = map[10]!;
  return Math.sqrt(
    m0 * m0 +
      m1 * m1 +
      m2 * m2 +
      m4 * m4 +
      m5 * m5 +
      m6 * m6 +
      m8 * m8 +
      m9 * m9 +
      m10 * m10,
  );
}
