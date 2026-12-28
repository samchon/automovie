import { writeSineCosine } from "../binary64/binary64Operations";
import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { prepareSparseLdl } from "../sparse-linear-algebra/prepareSparseLdl";
import { solveSparseLdl } from "../sparse-linear-algebra/solveSparseLdl";

/**
 * First embed the disk in a circle with equal neighbour weights. In this
 * chart the cotangent Laplacian has a positive definite free block. Solving
 * its free rows to zero minimises the sum of their squares without forming
 * normal equations. All position and joint channels share the same factor.
 */
export function smoothPatch(
  points: number[][], faces: readonly number[][], rim: readonly number[], first: number,
): boolean {
  const count = points.length - first;
  if (!count) return true;
  const chart = new Map<number, number[]>();
  const trig = new Float64Array(2);
  rim.forEach((id, i) => {
    const turn = 2 * Math.PI * i / rim.length;
    writeSineCosine(turn, trig, 0);
    chart.set(id, [trig[1]!, trig[0]!]);
  });
  const rows = Array.from({ length: count }, () => new Map<number, number>());
  function connect(a: number, b: number, weight: number): void {
    if (a < first) return;
    const row = rows[a - first]!;
    row.set(b, (row.get(b) ?? 0) + weight);
  }
  for (const face of faces)
    face.forEach((a, i) => {
      const b = face[(i + 1) % 4]!;
      connect(a, b, 1);
      connect(b, a, 1);
    });
  const mapped = extend(2, (id) => chart.get(id)!);
  if (!mapped) return false;
  mapped.forEach((uv, i) => chart.set(first + i, uv));
  for (const row of rows) row.clear();
  for (const face of faces) {
    // A quad has no preferred first corner. Average the two triangle
    // energies so rotating its index list cannot favour one diagonal.
    for (let start = 0; start < 4; ++start) {
      const triangle = [
        face[start]!,
        face[(start + 1) % 4]!,
        face[(start + 2) % 4]!,
      ];
      for (let i = 0; i < 3; ++i) {
        const o = chart.get(triangle[i]!)!;
        const a = triangle[(i + 1) % 3]!, b = triangle[(i + 2) % 3]!;
        if (a < first && b < first) continue;
        const p = chart.get(a)!, q = chart.get(b)!;
        const x = p[0]! - o[0]!, y = p[1]! - o[1]!;
        const u = q[0]! - o[0]!, v = q[1]! - o[1]!;
        const twice = x * v - y * u;
        if (twice <= 0) return false;
        const weight = (x * u + y * v) / (2 * twice);
        connect(a, b, weight);
        connect(b, a, weight);
      }
    }
  }
  const values = extend(points[rim[0]!]!.length, (id) => points[id]!);
  if (!values) return false;
  values.forEach((row, i) => {
    points[first + i] = row;
  });
  return true;

  function extend(
    channels: number,
    at: (id: number) => number[],
  ): number[][] | undefined {
    const diagonal = new Float64Array(count);
    const edges: IQuadraticEdge[] = [];
    const right = new Float64Array(count * channels);
    rows.forEach((row, i) => {
      for (const [id, weight] of row) {
        diagonal[i]! += weight;
        if (id >= first) {
          if (id - first > i)
            edges.push({ row: i, column: id - first, value: -weight });
        } else {
          const boundary = at(id);
          for (let k = 0; k < channels; ++k)
            right[i * channels + k]! += weight * boundary[k]!;
        }
      }
    });
    const factor = prepareSparseLdl(diagonal, edges);
    if (!factor) return undefined;
    const answer = solveSparseLdl(factor, right, channels);
    return rows.map((_, i) => [
      ...answer.subarray(i * channels, (i + 1) * channels),
    ]);
  }
}
