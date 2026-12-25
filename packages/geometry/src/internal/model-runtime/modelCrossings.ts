import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";

// Intersect the closed segment with the displayed triangle set. Exact
// determinant ratios identify a single hit even on shared edges and vertices.
export function modelCrossings(
  parts: readonly IAutoMovieModelPart[], mesh: (
    part: IAutoMovieModelPart,
  ) => IAutoMovieMesh,
  from: IAutoMovieVector3, to: IAutoMovieVector3,
): number {
  if (from.x === to.x && from.y === to.y && from.z === to.z)
    throw new RangeError("Crossings require a nonzero segment");
  let count: number = 0;
  for (const part of parts) {
    const { positions, indices } = mesh(part);
    const { translation, rotation, scale } = part.transform ?? identity();
    const at = preparePoint({ position: translation, rotation });
    const hits: Set<string> = new Set();
    const vertices: IAutoMovieVector3[] = [];
    const size: number = indices?.length ?? positions.length / 3;
    if (!Number.isInteger(size / 3))
      throw new RangeError("Invalid triangle list");
    for (let i: number = 0; i < size; i += 3) {
      const a = vertex(i);
      const b = vertex(i + 1);
      const c = vertex(i + 2);
      if (outside(a.x, b.x, c.x, from.x, to.x) || outside(a.y, b.y, c.y, from.y, to.y) ||
        outside(a.z, b.z, c.z, from.z, to.z)) continue;
      const grid = finiteBinary64Grid([
        from.x,
        from.y,
        from.z,
        to.x,
        to.y,
        to.z,
        a.x,
        a.y,
        a.z,
        b.x,
        b.y,
        b.z,
        c.x,
        c.y,
        c.z,
      ]);
      const direction = difference(3, 0);
      const e = difference(9, 6);
      const f = difference(12, 6);
      const s = difference(0, 6);
      const det: bigint = triple(e, direction, f);
      if (!det) {
        if (
          !triple(s, e, f) &&
          crossNonzero(e, f) &&
          overlapsCoplanar(e, f, s, direction)
        )
          throw new RangeError("A segment on a triangle has no discrete crossing count");
        continue;
      }
      const sign: bigint = det < 0n ? -1n : 1n;
      const den: bigint = sign * det;
      const u: bigint = sign * triple(s, direction, f);
      const v: bigint = sign * triple(e, direction, s);
      const t: bigint = sign * triple(f, s, e);
      if (u < 0n || v < 0n || u + v > den || t < 0n || t > den) continue;
      let x: bigint = den;
      let y: bigint = t;
      while (y) [x, y] = [y, x % y];
      hits.add(`${t / x}/${den / x}`);

      function difference(p: number, q: number): bigint[] {
        return [
          grid[p]! - grid[q]!,
          grid[p + 1]! - grid[q + 1]!,
          grid[p + 2]! - grid[q + 2]!,
        ];
      }
    }
    count += hits.size;

    function vertex(i: number): IAutoMovieVector3 {
      const j: number = indices?.[i] ?? i;
      vertices[j] ??= at({ x: scale.x * positions[3 * j]!,
        y: scale.y * positions[3 * j + 1]!, z: scale.z * positions[3 * j + 2]! });
      return vertices[j];
    }
  }
  return count;

  function outside(
    a: number,
    b: number,
    c: number,
    p: number,
    q: number,
  ): boolean {
    return Math.max(a, b, c) < Math.min(p, q) ||
      Math.min(a, b, c) > Math.max(p, q);
  }

  function triple(a: bigint[], b: bigint[], c: bigint[]): bigint {
    return a[0]! * cross(b, c, 1, 2) +
      a[1]! * cross(b, c, 2, 0) +
      a[2]! * cross(b, c, 0, 1);
  }

  function cross(a: bigint[], b: bigint[], i: number, j: number): bigint {
    return a[i]! * b[j]! - a[j]! * b[i]!;
  }

  function crossNonzero(a: bigint[], b: bigint[]): boolean {
    return !!(cross(a, b, 0, 1) || cross(a, b, 1, 2) || cross(a, b, 2, 0));
  }

  function overlapsCoplanar(
    e: bigint[],
    f: bigint[],
    start: bigint[],
    step: bigint[],
  ): boolean {
    for (let i: number = 0; i < 3; ++i) {
      const j: number = (i + 1) % 3;
      const d: bigint = cross(e, f, i, j);
      if (!d) continue;
      const sign: bigint = d > 0n ? 1n : -1n;
      const u: bigint = sign * cross(start, f, i, j);
      const v: bigint = sign * cross(e, start, i, j);
      const du: bigint = sign * cross(step, f, i, j);
      const dv: bigint = sign * cross(e, step, i, j);
      let low: bigint = 0n;
      let high: bigint = 1n;
      let l: bigint = 1n;
      let h: bigint = 1n;
      for (
        const [a, b] of
        [
          [u, du],
          [v, dv],
          [sign * d - u - v, -du - dv],
        ] as const
      ) {
        if (!b && a < 0n) return false;
        if (b > 0n && -a * l > low * b) [low, l] = [-a, b];
        if (b < 0n && a * h < high * -b) [high, h] = [a, -b];
      }
      return low * h <= high * l;
    }
    return false;
  }
}
