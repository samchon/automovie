import type { IDivideCells } from "./IDivideCells";

/**
 * A mesh of tetrahedra whose sides are divided one after another.
 *
 * A side that gets a point is divided in all cells around it at once, so two cells with a common face have the same points on
 * it. A cell is divided into two that together are the old one.
 */
export class CellMesh {
  /** Four point numbers for each cell. */
  readonly cells: number[];
  /** The given cell of which each cell is a part. */
  readonly parents: number[];
  /** Whether a cell was made or changed. */
  readonly changed: Set<number> = new Set();
  /** Heights of each point, five numbers each. */
  readonly heights: number[] = [];
  /** The given points that each new one comes from, and their weights. */
  readonly origins: (readonly (readonly [number, number])[])[] = [];
  /** Faces that were cut before, three point numbers each. */
  readonly faces: number[][];
  /** Sides at which earlier cuts end. */
  readonly front: number[][];
  /** The cells around each point. */
  private readonly around: Map<number, Set<number>> = new Map();

  /** @param known How many points are given. */
  constructor(
    { cells, faces, front }: Pick<IDivideCells, "cells" | "faces" | "front">,
    private readonly known: number,
  ) {
    this.cells = Array.from(cells);
    this.parents = Array.from({ length: cells.length / 4 }, (_, cell) => cell);
    this.faces =
      Array.from({ length: faces.length / 3 }, (_, face) => [...faces.subarray(3 * face, 3 * face + 3)]);
    this.front =
      Array.from({ length: front.length / 2 }, (_, side) => [...front.subarray(2 * side, 2 * side + 2)]);
    for (const [at, point] of this.cells.entries())
      this.cellsAt(point).add(at >> 2);
  }

  /** The cells around a point. */
  cellsAt(point: number): Set<number> {
    const own: Set<number> | undefined = this.around.get(point);
    if (own !== undefined) return own;
    const made: Set<number> = new Set();
    this.around.set(point, made);
    return made;
  }

  /**
   * Lay a point into a side.
   *
   * @param share How far it lies from `a` toward `b`, above 0 and below 1.
   * @returns The number of the point. Its heights are the means of those of both ends.
   */
  divide(a: number, b: number, share: number): number {
    const sums: Map<number, number> = new Map();
    for (const [end, weight] of [[a, 1 - share], [b, share]] as const)
      for (
        const [point, own] of
        end < this.known ? [[end, 1] as const] : this.origins[end - this.known]!
      )
        sums.set(point, (sums.get(point) ?? 0) + weight * own);
    const made: number = this.known + this.origins.push([...sums].sort((
      [one],
      [other],
    ) => one - other)) -
      1;
    for (let k: number = 0; k < 5; ++k)
      this.heights.push((1 - share) * this.heights[5 * a + k]! + share * this.heights[5 * b + k]!);

    const { cells, parents } = this;
    const far: Set<number> = this.cellsAt(b);
    for (
      const cell of
      [...this.cellsAt(a)].filter((one) => far.has(one)).sort(
        (one, other) => one - other,
      )
    ) {
      const twin: number = cells.length / 4;
      for (let at: number = 4 * cell; at < 4 * cell + 4; ++at) {
        const corner: number = cells[at]!;
        const other: number = corner === a ? made : corner;
        cells.push(other);
        this.cellsAt(other).add(twin);
        if (corner === b) cells[at] = made;
      }
      far.delete(cell);
      this.cellsAt(made).add(cell);
      parents.push(parents[cell]!);
      this.changed.add(cell).add(twin);
    }
    for (const list of [this.faces, this.front])
      for (const item of [...list]) {
        if (!item.includes(a) || !item.includes(b)) continue;
        list.push(item.map((point) => (point === a ? made : point)));
        item[item.indexOf(b)] = made;
      }
    return made;
  }
}
