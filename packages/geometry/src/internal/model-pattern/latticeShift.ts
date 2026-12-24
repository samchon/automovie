/** Share of a step by which a row of a lattice is moved. The shifts run again when the rows go on, to either side. */
export function latticeShift(shifts: readonly number[], row: number): number {
  const count: number = shifts.length;
  return shifts[((row % count) + count) % count]!;
}
