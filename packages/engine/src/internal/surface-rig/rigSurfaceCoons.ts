/** Bind an in-place Coons interior writer from four patch sides. */
export function rigSurfaceCoons(
  grid: number[][],
): (targets: Float64Array) => void {
  const rows: number = grid.length - 1;
  const columns: number = grid[0]!.length - 1;
  const terms: number[] = [];
  for (let j: number = 1; j < rows; ++j)
    for (let i: number = 1; i < columns; ++i) {
      const s: number = i / columns;
      const t: number = j / rows;
      terms.push(
        3 * grid[j]![i]!,
        3 * grid[0]![i]!,
        1 - t,
        3 * grid[rows]![i]!,
        t,
        3 * grid[j]![0]!,
        1 - s,
        3 * grid[j]![columns]!,
        s,
      );
      terms.push(
        3 * grid[0]![0]!,
        -(1 - s) * (1 - t),
        3 * grid[0]![columns]!,
        -s * (1 - t),
        3 * grid[rows]![0]!,
        -(1 - s) * t,
        3 * grid[rows]![columns]!,
        -s * t,
      );
    }
  const coons: Float64Array = Float64Array.from(terms);
  return (targets: Float64Array): void => {
    for (let k: number = 0; k < coons.length; k += 17) {
      const o: number = coons[k]!;
      for (let c: number = 0; c < 3; ++c) {
        let sum: number = 0;
        for (let w: number = k + 1; w < k + 17; w += 2)
          sum += targets[coons[w]! + c]! * coons[w + 1]!;
        targets[o + c] = sum;
      }
    }
  };
}
