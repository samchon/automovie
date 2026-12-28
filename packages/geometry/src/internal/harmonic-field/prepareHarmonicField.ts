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

  function addEdge(a: number, b: number, value: number): void {
    const from: number = a < b ? a : b;
    const to: number = a < b ? b : a;
    const key: number | string = edgeKey(from, to);
    const known: number | undefined = edges.get(key);
    if (known === undefined) {
      edges.set(key, weights.length);
      ends.push(from, to);
      weights.push(value);
    } else weights[known] = weights[known]! + value;
  }

  for (let t: number = 0; t < indices.length; t += 3) {
    const v0: number = indices[t]!;
    const v1: number = indices[t + 1]!;
    const v2: number = indices[t + 2]!;
    const f0: boolean = Boolean(free[v0]);
    const f1: boolean = Boolean(free[v1]);
    const f2: boolean = Boolean(free[v2]);
    if (!f0 && !f1 && !f2) continue;
    const o0: number = 3 * v0;
    const o1: number = 3 * v1;
    const o2: number = 3 * v2;
    const p0x: number = positions[o0]!;
    const p0y: number = positions[o0 + 1]!;
    const p0z: number = positions[o0 + 2]!;
    const p1x: number = positions[o1]!;
    const p1y: number = positions[o1 + 1]!;
    const p1z: number = positions[o1 + 2]!;
    const p2x: number = positions[o2]!;
    const p2y: number = positions[o2 + 1]!;
    const p2z: number = positions[o2 + 2]!;
    const e01x: number = p1x - p0x;
    const e01y: number = p1y - p0y;
    const e01z: number = p1z - p0z;
    const e02x: number = p2x - p0x;
    const e02y: number = p2y - p0y;
    const e02z: number = p2z - p0z;
    // Compute 2*area once per triangle instead of once per corner.
    const twiceArea: number = hypotBinary64(
      e01y * e02z - e01z * e02y,
      e01z * e02x - e01x * e02z,
      e01x * e02y - e01y * e02x,
    );
    if (!(twiceArea > 0)) continue;
    const e12x: number = p2x - p1x;
    const e12y: number = p2y - p1y;
    const e12z: number = p2z - p1z;
    if (f1 || f2)
      addEdge(v1, v2, (0.5 * (e01x * e02x + e01y * e02y + e01z * e02z)) / twiceArea);
    if (f2 || f0)
      addEdge(v2, v0, (0.5 * -(e01x * e12x + e01y * e12y + e01z * e12z)) / twiceArea);
    if (f0 || f1)
      addEdge(v0, v1, (0.5 * (e02x * e12x + e02y * e12y + e02z * e12z)) / twiceArea);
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
  const diagonal: Float64Array = new Float64Array(rows);
  const couplings: IQuadraticEdge[] = [];
  let boundaryCount: number = 0;
  for (let i: number = 0; i < rows; ++i) {
    let sum: number = 0;
    const inList: readonly [number, number][] = inner[i]!;
    for (let k: number = 0; k < inList.length; ++k) {
      const [vertex, weight]: [number, number] = inList[k]!;
      sum += weight;
      const column: number = row[vertex]!;
      if (i < column) couplings.push({ row: i, column, value: -weight });
    }
    const outList: readonly [number, number][] = outer[i]!;
    boundaryCount += outList.length;
    for (let k: number = 0; k < outList.length; ++k) sum += outList[k]![1];
    diagonal[i] = sum;
  }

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
  const boundaryRow: Int32Array = new Int32Array(boundaryCount);
  const boundaryVertex: Int32Array = new Int32Array(boundaryCount);
  const boundaryWeight: Float64Array = new Float64Array(boundaryCount);
  for (let i: number = 0, write: number = 0; i < rows; ++i) {
    const outList: readonly [number, number][] = outer[i]!;
    for (let k: number = 0; k < outList.length; ++k, ++write) {
      boundaryRow[write] = i;
      boundaryVertex[write] = outList[k]![0];
      boundaryWeight[write] = outList[k]![1];
    }
  }
  return {
    vertices,
    row,
    boundary: {
      row: boundaryRow,
      vertex: boundaryVertex,
      weight: boundaryWeight,
    },
    unanchored,
    solve,
  };
}
