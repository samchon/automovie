import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import type { ISparseLdl } from "../sparse-linear-algebra/ISparseLdl";
import { prepareSparseLdl } from "../sparse-linear-algebra/prepareSparseLdl";
import { solveSparseLdl } from "../sparse-linear-algebra/solveSparseLdl";
import type { IHarmonicField } from "./IHarmonicField";
import type { IHarmonicFieldInput } from "./IHarmonicFieldInput";

/**
 * Prepare the extension of values fixed on some vertices of a mesh over the
 * free ones: the discrete Laplace equation with cotangent edge weights.
 *
 * The two half cotangents of an edge are summed first and a negative sum is dropped,
 * so a free value never leaves the range of the fixed ones. A triangle without area
 * adds nothing. A free vertex without an edge has no row.
 *
 * The system is factored once and serves any number of values by substitution.
 *
 * @returns The rows, their fixed neighbours and the solver.
 */
export function prepareHarmonicField(
  input: IHarmonicFieldInput,
): IHarmonicField {
  const { positions, indices, free }: IHarmonicFieldInput = input;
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
    const cross: number = hypotBinary64(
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
      if (!free[a] && !free[b]) continue;
      const from: number = Math.min(a, b);
      const to: number = Math.max(a, b);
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
    else outer[row[own]!]!.push([other, weight]);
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
  const couplings: IQuadraticEdge[] = inner.flatMap((
    list: [number, number][],
    i: number,
  ) =>
    list.map(([vertex, weight]: [number, number]): IQuadraticEdge => ({ row: i, column: row[vertex]!, value: -weight }))
      .filter(({ column }: IQuadraticEdge): boolean => i < column));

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
      for (const [vertex] of inner[i]!) {
        const j: number = row[vertex]!;
        if (seen[j]) continue;
        seen[j] = 1;
        part.push(j);
      }
    }
    if (!anchored) {
      unanchored.push(first);
      for (const i of part) seen[i] = 2;
    }
  }

  // Preserve the public row numbers, including the first row of every
  // floating component. Only a prescribed load there needs the full system.
  const active: number[] | undefined = unanchored.length
    ? vertices.map((_, i) => i).filter((i) => seen[i] === 1)
    : undefined;
  let whole: ISparseLdl | undefined;
  let fixed: ISparseLdl | undefined;
  function solve(load: Float64Array, channels: number): Float64Array {
    if (!load.some((value) => value !== 0))
      return new Float64Array(load.length);
    if (!active || load.some((value, k) =>
      value !== 0 && seen[Math.floor(k / channels)] === 2,
    )) {
      whole ??= prepareSparseLdl(diagonal, couplings)!;
      return solveSparseLdl(whole, load, channels);
    }
    if (!fixed) {
      const compact = new Int32Array(rows);
      active.forEach((i, j) => {
        compact[i] = j;
      });
      fixed = prepareSparseLdl(
        Float64Array.from(active, (i) => diagonal[i]!),
        couplings.filter((edge) => seen[edge.row] === 1).map((edge) => ({
          row: compact[edge.row]!,
          column: compact[edge.column]!,
          value: edge.value,
        })),
      )!;
    }
    const right = new Float64Array(active.length * channels);
    active.forEach((i, j) => {
      for (let k = 0; k < channels; ++k)
        right[j * channels + k] = load[i * channels + k]!;
    });
    const values = solveSparseLdl(fixed, right, channels);
    const result = new Float64Array(load.length);
    active.forEach((i, j) => {
      for (let k = 0; k < channels; ++k)
        result[i * channels + k] = values[j * channels + k]!;
    });
    return result;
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
