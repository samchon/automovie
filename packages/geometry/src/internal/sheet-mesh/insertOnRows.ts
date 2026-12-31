/** Put a point into every row of a mesh that has the edge it divides, between the two ends of it. */
export function insertOnRows(
  rows: readonly number[][],
  a: number,
  b: number,
  point: number,
): void {
  for (const row of rows)
    for (let at: number = row.length - 1; at > 0; --at) {
      const from: number = row[at - 1]!;
      const to: number = row[at]!;
      if ((from === a && to === b) || (from === b && to === a))
        row.splice(at, 0, point);
    }
}
