import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import { solveConjugateGradients } from "../sparse-linear-algebra/solveConjugateGradients";
import type { IHarmonicField } from "./IHarmonicField";
import type { IHarmonicFieldInput } from "./IHarmonicFieldInput";

/**
 * Prepare the extension of values fixed on some vertices of a mesh over the
 * free ones: the discrete Laplace equation with cotangent edge weights.
 *
 * Copies at one place are one vertex, so a seam does not stop the field. The two
 * half cotangents of an edge are summed first and a negative sum is dropped, so
 * a free value never leaves the range of the fixed ones. A triangle without area
 * or with two corners at one place adds nothing. A free vertex without an edge
 * has no row.
 *
 * The system is built once and serves any number of values. It is solved by
 * conjugate gradients to a millionth of the load.
 *
 * @returns The rows, their fixed neighbours and the solver.
 */
export function prepareHarmonicField(input: IHarmonicFieldInput): IHarmonicField {
  const { positions, indices, coincident, free, carrier }: IHarmonicFieldInput = input;
  const count: number = positions.length / 3;
  const edgeKey: (from: number, to: number) => number | string =
    createMeshEdgeKey(count);
  const edges: Map<number | string, number> = new Map();
  const ends: number[] = [];
  const weights: number[] = [];

  /** Half the cotangent of a triangle's angle at `o`, or zero without area. */
  function halfCotangent(o: number, a: number, b: number): number {
    const ux: number = positions[3 * a]! - positions[3 * o]!;
    const uy: number = positions[3 * a + 1]! - positions[3 * o + 1]!;
    const uz: number = positions[3 * a + 2]! - positions[3 * o + 2]!;
    const vx: number = positions[3 * b]! - positions[3 * o]!;
    const vy: number = positions[3 * b + 1]! - positions[3 * o + 1]!;
    const vz: number = positions[3 * b + 2]! - positions[3 * o + 2]!;
    const cross: number = Math.hypot(
      uy * vz - uz * vy,
      uz * vx - ux * vz,
      ux * vy - uy * vx,
    );
    return cross > 0 ? (0.5 * (ux * vx + uy * vy + uz * vz)) / cross : 0;
  }
  for (let t: number = 0; t < indices.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = indices[t + ((k + 1) % 3)]!;
      const b: number = indices[t + ((k + 2) % 3)]!;
      const o: number = indices[t + k]!;
      const from: number = Math.min(coincident[a]!, coincident[b]!);
      const to: number = Math.max(coincident[a]!, coincident[b]!);
      if (
        from === to ||
        coincident[o] === from ||
        coincident[o] === to ||
        (!free[from] &&
        !free[to])
      )
        continue;
      const key: number | string = edgeKey(from, to);
      const known: number | undefined = edges.get(key);
      if (known === undefined) {
        edges.set(key, weights.length);
        ends.push(from, to);
        weights.push(halfCotangent(o, a, b));
      } else weights[known] = weights[known]! + halfCotangent(o, a, b);
    }

  // Each positive edge gives one entry to the row of either free end.
  const row: Int32Array = new Int32Array(count).fill(-1);
  const vertices: number[] = [];
  const inner: [number, number][][] = [];
  const outer: [number, number][][] = [];
  function enter(own: number, other: number, weight: number): void {
    if (!free[own]) return;
    if (row[own] === -1) {
      row[own] = vertices.length;
      vertices.push(own);
      inner.push([]);
      outer.push([]);
    }
    if (free[other]) inner[row[own]!]!.push([other, weight]);
    else outer[row[own]!]!.push([carrier?.get(other) ?? other, weight]);
  }
  for (let e: number = 0; e < weights.length; ++e) {
    if (!(weights[e]! > 0)) continue;
    enter(ends[2 * e]!, ends[2 * e + 1]!, weights[e]!);
    enter(ends[2 * e + 1]!, ends[2 * e]!, weights[e]!);
  }
  const rows: number = vertices.length;
  const diagonal: Float64Array = Float64Array.from(
    vertices,
    (_: number, i: number): number =>
      [...inner[i]!, ...outer[i]!].reduce(
        (sum: number, [, weight]: [number, number]): number => sum + weight,
        0,
      ),
  );
  const start: Int32Array = new Int32Array(rows + 1);
  for (let i: number = 0; i < rows; ++i)
    start[i + 1] = start[i]! + inner[i]!.length;
  const neighbour: Int32Array = Int32Array.from(
    inner.flat(),
    ([vertex]: [number, number]): number => row[vertex]!,
  );
  const coupling: Float64Array = Float64Array.from(
    inner.flat(),
    ([, weight]: [number, number]): number => weight,
  );

  // A part whose rows have no fixed neighbour among them all stands free.
  const seen: Uint8Array = new Uint8Array(rows);
  const unanchored: number[] = [];
  for (let first: number = 0; first < rows; ++first) {
    if (seen[first]) continue;
    seen[first] = 1;
    const part: number[] = [first];
    let anchored: boolean = false;
    for (const i of part) {
      anchored ||= outer[i]!.length > 0;
      for (let e: number = start[i]!; e < start[i + 1]!; ++e) {
        const j: number = neighbour[e]!;
        if (seen[j]) continue;
        seen[j] = 1;
        part.push(j);
      }
    }
    if (!anchored) unanchored.push(first);
  }

  function solve(load: Float64Array, channels: number): Float64Array {
    return solveConjugateGradients({
      diagonal,
      load,
      channels,
      tolerance: 1e-12,
      limit: rows,
      apply(from: Float64Array, to: Float64Array): void {
        for (let i: number = 0; i < rows; ++i) {
          const at: number = channels * i;
          for (let c: number = 0; c < channels; ++c)
            to[at + c] = diagonal[i]! * from[at + c]!;
          for (let e: number = start[i]!; e < start[i + 1]!; ++e) {
            const other: number = channels * neighbour[e]!;
            for (let c: number = 0; c < channels; ++c)
              to[at + c] = to[at + c]! - coupling[e]! * from[other + c]!;
          }
        }
      },
    });
  }
  return {
    vertices,
    row,
    boundary: {
      row: Int32Array.from(
        outer.flatMap((list: [number, number][], i: number): number[] =>
          list.map((): number => i),
        ),
      ),
      vertex: Int32Array.from(
        outer.flat(),
        ([vertex]: [number, number]): number => vertex,
      ),
      weight: Float64Array.from(
        outer.flat(),
        ([, weight]: [number, number]): number => weight,
      ),
    },
    unanchored,
    solve,
  };
}
