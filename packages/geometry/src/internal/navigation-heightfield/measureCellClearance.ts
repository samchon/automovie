import type { INavigationCell } from "./INavigationCell";

// RecastNavigation 9f4ce64458dfae86e1239c525ddc219c4e9e06f1,
// Recast/Source/RecastArea.cpp:75–280 erodes the compact field. Its
// chamfer weights approximate distance. Here the whole closed cell must
// clear a disc. Use the separable Euclidean transform from OpenCV
// 0d7b24b1762e8aab85fc750e668dede0e7625003, modules/imgproc/
// src/distransform.cpp:694–865 and test/test_distancetransform.cpp:66–100,
// 165–211, with integer intersections and no saturation.
export function measureCellClearance(cells: INavigationCell[]): void {
  // Two unit squares separated by k indices have axis gap max(0, |k|-1).
  // Count occupied cells before the gap in both Z directions.
  const last: Map<number, INavigationCell> = new Map();
  for (const cell of cells) {
    const before: INavigationCell | undefined = last.get(cell.x);
    cell.clearance =
      before?.z === cell.z - 1 ? before.clearance + 1 : 0;
    last.set(cell.x, cell);
  }
  last.clear();
  for (let i: number = cells.length - 1; i >= 0; i--) {
    const cell: INavigationCell = cells[i]!;
    const after: INavigationCell | undefined = last.get(cell.x);
    cell.clearance =
      after?.z === cell.z + 1 ? Math.min(cell.clearance, after.clearance + 1) : 0;
    last.set(cell.x, cell);
  }

  // The nearest absent column ends each run. A site beyond that column
  // cannot be nearer. Reuse the lower envelope workspace across rows.
  const sites: number[] = [];
  const offsets: number[] = [];
  const starts: number[] = [];
  for (let begin: number = 0; begin < cells.length; ) {
    let end: number = begin + 1;
    while (
      end < cells.length &&
      cells[end]!.z === cells[begin]!.z &&
      cells[end]!.x === cells[end - 1]!.x + 1
    )
      end++;
    const width: number = end - begin;
    let count: number = 0;
    for (let q: number = 0; q < width; q++) {
      // Move the vertical site one cell toward the query in X. This
      // converts centre distances to the horizontal gap of the squares.
      const i: number = begin + q;
      const dz: number =
        i === begin || i === end - 1
          ? 0
          : Math.min(
              cells[i - 1]!.clearance,
              cells[i]!.clearance,
              cells[i + 1]!.clearance,
            );
      const offset: number = q * q + dz * dz;
      if (!Number.isSafeInteger(offset))
        throw new RangeError("Squared cell distance exceeds integer precision");
      let start: number = 0;
      while (count > 0) {
        // First integer x where (x-q)^2 + dz^2 wins. Compute ceil(n/d)
        // by removing the remainder before division to avoid rounding.
        const n: number = offset - offsets[count - 1]!;
        const d: number = 2 * (q - sites[count - 1]!);
        start = n <= 0 ? 0 : 1 + (n - 1 - ((n - 1) % d)) / d;
        if (start > starts[count - 1]!) break;
        count--;
      }
      sites[count] = q;
      offsets[count] = offset;
      starts[count] = count === 0 ? 0 : start;
      count++;
    }
    let k: number = 0;
    for (let x: number = 0; x < width; x++) {
      while (k + 1 < count && starts[k + 1]! <= x) k++;
      const site: number = sites[k]!;
      const dx: number = x - site;
      // Both endpoints have zero vertical cost, so the winning distance
      // is bounded by the squared run length already admitted above.
      cells[begin + x]!.clearance = offsets[k]! - site * site + dx * dx;
    }
    begin = end;
  }
}
