import type { IHumanBodyRowBinding } from "./IHumanBodyRowBinding";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";

/**
 * Give vertices without a row the row of the nearest vertex that has one,
 * transferred or anchored.
 *
 * @param input The skin and its rows, which take the new ones.
 * @param vertices First seam copies without a row.
 * @returns The vertices that took a row, ascending; none where no vertex of the
 *   skin has any.
 */
export function borrowHumanBodyWeightRows(
  input: IHumanBodyRowBinding,
  vertices: readonly number[],
): number[] {
  if (vertices.length === 0) return [];
  const { positions, coincident, boneIndices, weights, rows, palette }: IHumanBodyRowBinding = input;
  const lenders: number[] = [];
  for (let v: number = 0; v < coincident.length; ++v)
    if (coincident[v] === v && (rows.counts[v]! > 0 ||
      anchored(v)))
      lenders.push(v);
  if (lenders.length === 0) return [];

  const values: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  for (const vertex of vertices) {
    const lender: number = nearest(vertex);
    let count: number = 0;
    let sum: number = 0;
    function take(slot: number, weight: number): void {
      if (weight <= 0) return;
      if (values[slot] === 0) used[count++] = slot;
      values[slot] = values[slot]! + weight;
      sum += weight;
    }
    const start: number = rows.starts[lender]!;
    if (start >= 0)
      for (let k: number = start; k < start + rows.counts[lender]!; ++k)
        take(rows.slots[k]!, rows.weights[k]!);
    else
      for (let k: number = 4 * lender; k < 4 * lender + 4; ++k)
        take(boneIndices[k]!, weights[k]!);
    appendHumanBodyWeightDenseRow(rows, vertex, used, count, values, sum);
    for (let i: number = 0; i < count; ++i) values[used[i]!] = 0;
  }
  return [...vertices].sort((a: number, b: number): number => a - b);

  function anchored(v: number): boolean {
    for (let k: number = 4 * v; k < 4 * v + 4; ++k)
      if (weights[k]! > 0) return true;
    return false;
  }

  function nearest(vertex: number): number {
    let found: number = lenders[0]!;
    let least: number = Infinity;
    for (const v of lenders) {
      const x: number = positions[3 * v]! - positions[3 * vertex]!;
      const y: number = positions[3 * v + 1]! - positions[3 * vertex + 1]!;
      const z: number = positions[3 * v + 2]! - positions[3 * vertex + 2]!;
      const square: number = x * x + y * y + z * z;
      if (square < least) {
        least = square;
        found = v;
      }
    }
    return found;
  }
}
