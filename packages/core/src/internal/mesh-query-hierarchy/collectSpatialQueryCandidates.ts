import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSpatialQueryEntry,
} from "@automovie/interface";

export function collectSpatialQueryCandidates<
  T extends IAutoMovieSpatialQueryEntry,
>(
  hierarchy: IAutoMovieMeshQueryHierarchy<T>,
  subject: IAutoMovieSpatialQueryEntry,
  cell: number,
  population: "overlap" | "shared-cell",
): T[] {
  if (cell <= 0)
    throw new Error("Spatial candidate ordering needs a positive cell width.");
  function cellOf(value: number): number {
    return Math.floor(value / cell);
  }
  const coordinate: (value: number) => number =
    population === "shared-cell" ? cellOf : (value: number): number => value;
  const subjectLow: number[] = subject.low.map(coordinate);
  const subjectHigh: number[] = subject.high.map(coordinate);
  function overlaps(low: number[], high: number[]): boolean {
    for (let axis: number = 0; axis < 3; axis++)
      if (
        coordinate(high[axis]!) < subjectLow[axis]! ||
        coordinate(low[axis]!) > subjectHigh[axis]!
      )
        return false;
    return true;
  }
  const candidates: T[] = [];
  const pending: IAutoMovieMeshQueryHierarchy<T>[] = [hierarchy];
  while (pending.length > 0) {
    const node: IAutoMovieMeshQueryHierarchy<T> = pending.pop()!;
    if (node.type !== "leaf" && node.type !== "branch")
      throw new Error("Mesh query hierarchy needs a leaf or branch node.");
    if (!overlaps(node.low, node.high)) continue;
    if (node.type === "leaf") {
      for (const entry of node.triangles)
        if (overlaps(entry.low, entry.high)) candidates.push(entry);
    } else pending.push(node.left, node.right);
  }
  if (candidates.length < 2) return candidates;
  const floor: number[] =
    population === "shared-cell" ? subjectLow : subjectLow.map(cellOf);
  return candidates
    .map((entry) => ({
      entry,
      cell: [0, 1, 2].map((axis) =>
        Math.max(floor[axis]!, cellOf(entry.low[axis]!)),
      ),
    }))
    .sort((a, b): number => {
      for (let axis: number = 0; axis < 3; axis++) {
        if (a.cell[axis]! < b.cell[axis]!) return -1;
        if (a.cell[axis]! > b.cell[axis]!) return 1;
      }
      return a.entry.ordinal - b.entry.ordinal;
    })
    .map(({ entry }): T => entry);
}
