/**
 * Carry the shifts of one face onto another with the same triangles, by how
 * each triangle turns and stretches.
 *
 * A shift copied to a larger or a turned cheek is wrong, while the local change
 * of shape is right. So take the matrix `S` by which an expression changes each
 * source triangle, its normal scaled by the root of its area, and find the
 * shifts `u` of the target whose gradients come nearest to `S - I`, weighted by
 * area: `min sum area |grad u - (S - I)|^2`. Its normal equations are the
 * target's cotangent Laplacian. A vertex that the source holds stays held, so
 * a shift ends where it ends on the source.
 *
 * Solved by conjugate gradients under a diagonal preconditioner, from the
 * source's own shifts, which are the answer on an equal face.
 *
 * @reference Sumner and Popovic 2004, Deformation Transfer for Triangle Meshes,
 *   doi:10.1145/1015706.1015736: the triangle matrices.
 * @reference dafei-qin/NFR_pytorch 664488e, `deformation_transfer.py` (MIT): the
 *   solve for vertices alone, weighted by area. Method only.
 * @param from Rest positions of the source, three per vertex.
 * @param to Rest positions of the target, three per vertex.
 * @param triangles Vertex indices both share, three per triangle.
 * @returns The target's shifts for the source's, dense, three per vertex.
 */
export function prepareHumanFaceUnitTransfer(
  from: ArrayLike<number>,
  to: ArrayLike<number>,
  triangles: ArrayLike<number>,
): (shifts: Float64Array) => Float64Array {
  const vertexCount: number = to.length / 3;
  // Inverse source frames, the target's shape gradients and its areas.
  const kept: number[] = [];
  const inverses: number[] = [];
  const gradients: number[] = [];
  const areas: number[] = [];
  for (let t: number = 0; t < triangles.length; t += 3) {
    const corners: [number, number, number] = [
      triangles[t]!,
      triangles[t + 1]!,
      triangles[t + 2]!,
    ];
    const inverse: number[] | null = invert(frame(from, null, corners));
    const slopes: { area: number; values: number[] } | null = slope(
      to,
      corners,
    );
    if (inverse === null || slopes === null) continue;
    kept.push(...corners);
    inverses.push(...inverse);
    gradients.push(...slopes.values);
    areas.push(slopes.area);
  }

  // The Laplacian's rows, compressed. A corner pair adds area * grad_a . grad_b.
  const rows: Map<number, number>[] = Array.from(
    { length: vertexCount },
    () => new Map(),
  );
  areas.forEach((area, f): void => {
    for (let a: number = 0; a < 3; ++a)
      for (let b: number = 0; b < 3; ++b) {
        const [p, q] = [9 * f + 3 * a, 9 * f + 3 * b];
        const value: number = area * (gradients[p]! * gradients[q]! +
          gradients[p + 1]! * gradients[q + 1]! + gradients[p + 2]! * gradients[q + 2]!);
        const row: Map<number, number> = rows[kept[3 * f + a]!]!;
        const column: number = kept[3 * f + b]!;
        row.set(column, (row.get(column) ?? 0) + value);
      }
  });
  const starts: Int32Array = new Int32Array(vertexCount + 1);
  rows.forEach((row, v): void => {
    starts[v + 1] = starts[v]! + row.size;
  });
  const columns: Int32Array = new Int32Array(starts[vertexCount]!);
  const values: Float64Array = new Float64Array(starts[vertexCount]!);
  const diagonal: Float64Array = new Float64Array(vertexCount);
  rows.forEach((row, v): void => {
    let k: number = starts[v]!;
    for (const [column, value] of row) {
      columns[k] = column;
      values[k++] = value;
      if (column === v) diagonal[v] = value;
    }
  });

  return (shifts: Float64Array): Float64Array => {
    const free: number[] = [];
    for (let v: number = 0; v < vertexCount; ++v)
      if (
        diagonal[v]! > 0 &&
        (shifts[3 *
        v] !== 0 ||
        shifts[3 * v +
        1] !== 0 ||
        shifts[3 * v +
        2] !== 0)
      )
        free.push(v);
    const out: Float64Array = Float64Array.from(shifts);
    if (free.length === 0) return out;
    // The weak divergence of the wanted gradients.
    const right: Float64Array = new Float64Array(3 * vertexCount);
    for (let f: number = 0; f < areas.length; ++f) {
      const corners: [number, number, number] = [
        kept[3 * f]!,
        kept[3 * f + 1]!,
        kept[3 * f + 2]!,
      ];
      if (
        corners.every((v): boolean => shifts[3 * v] === 0 && shifts[3 * v + 1] === 0 && shifts[3 * v + 2] === 0)
      )
        continue;
      const posed: number[] = frame(from, shifts, corners);
      for (let i: number = 0; i < 3; ++i) {
        // Row i of S - I.
        const s: number[] = [0, 1, 2].map((j): number =>
          posed[i]! * inverses[9 * f + j]! + posed[3 + i]! * inverses[9 * f + 3 + j]! +
          posed[6 + i]! * inverses[9 * f + 6 + j]! - (i === j ? 1 : 0));
        for (let a: number = 0; a < 3; ++a) {
          const g: number = 9 * f + 3 * a;
          const at: number = 3 * corners[a]! + i;
          right[at] = right[at]! + areas[f]! *
            (s[0]! * gradients[g]! +
              s[1]! * gradients[g +
              1]! +
              s[2]! * gradients[g +
              2]!);
        }
      }
    }
    for (let i: number = 0; i < 3; ++i) solve(free, right, out, i);
    return out;
  };

  function solve(
    free: readonly number[],
    right: Float64Array,
    x: Float64Array,
    i: number,
  ): void {
    const residual: Float64Array = new Float64Array(vertexCount);
    const direction: Float64Array = new Float64Array(vertexCount);
    const image: Float64Array = new Float64Array(vertexCount);
    let energy: number = 0;
    let scale: number = 0;
    for (const v of free) {
      let sum: number = right[3 * v + i]!;
      for (let k: number = starts[v]!; k < starts[v +
        1]!; ++k)
        sum -= values[k]! * x[3 * columns[k]! +
        i]!;
      residual[v] = sum;
      direction[v] = sum / diagonal[v]!;
      energy += sum * direction[v]!;
      scale += right[3 * v + i]! * right[3 * v + i]! / diagonal[v]!;
    }
    for (
      let round: number = 0;
      energy > TOLERANCE * TOLERANCE * scale && round < free.length;
      ++round
    ) {
      let curvature: number = 0;
      for (const v of free) {
        let sum: number = 0;
        for (let k: number = starts[v]!; k < starts[v +
          1]!; ++k)
          sum += values[k]! * direction[columns[k]!]!;
        image[v] = sum;
        curvature += sum * direction[v]!;
      }
      const step: number = energy / curvature;
      let next: number = 0;
      for (const v of free) {
        x[3 * v + i] = x[3 * v + i]! + step * direction[v]!;
        const left: number = residual[v]! - step * image[v]!;
        residual[v] = left;
        next += left * left / diagonal[v]!;
      }
      for (const v of free)
        direction[v] =
        residual[v]! / diagonal[v]! + next / energy * direction[v]!;
      energy = next;
    }
  }
}

/** Two edges and the scaled normal of a triangle, by column, after optional shifts. */
function frame(
  p: ArrayLike<number>,
  shifts: Float64Array | null,
  [a, b, c]: readonly [number, number, number],
): number[] {
  const at = (v: number, k: number): number => p[3 * v +
    k]! +
    (shifts === null ? 0 : shifts[3 * v + k]!);
  const u: number[] = [0, 1, 2].map((k): number => at(b, k) - at(a, k));
  const w: number[] = [0, 1, 2].map((k): number => at(c, k) - at(a, k));
  const n: number[] = cross(u, w);
  const root: number = Math.sqrt(Math.hypot(...n));
  return [...u, ...w, ...n.map((x): number => (root > 0 ? x / root : 0))];
}

function cross(a: readonly number[], b: readonly number[]): number[] {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}

/** The inverse of a matrix given by columns, by rows, or null when it is flat. */
function invert(m: readonly number[]): number[] | null {
  const [u, w, n] = [m.slice(0, 3), m.slice(3, 6), m.slice(6, 9)];
  const [first, second, third] = [cross(w, n), cross(n, u), cross(u, w)];
  const volume: number = u[0]! * first[0]! +
    u[1]! * first[1]! +
    u[2]! * first[2]!;
  if (!(volume > 0)) return null;
  return [...first, ...second, ...third].map((x): number => x / volume);
}

/** A triangle's area and the gradient of each corner's hat function, or null when it is flat. */
function slope(
  p: ArrayLike<number>,
  corners: readonly [number, number, number],
): { area: number; values: number[] } | null {
  const edge = (a: number, b: number): number[] =>
    [0, 1, 2].map(
      (k): number => p[3 * corners[b]! + k]! - p[3 * corners[a]! + k]!,
    );
  const n: number[] = cross(edge(0, 1), edge(0, 2));
  const square: number = n[0]! * n[0]! + n[1]! * n[1]! + n[2]! * n[2]!;
  if (!(square > 0)) return null;
  return {
    area: Math.sqrt(square) / 2,
    values: [edge(1, 2), edge(2, 0), edge(0, 1)].flatMap((opposite): number[] =>
      cross(n, opposite).map((x): number => x / square),
    ),
  };
}

/** Residual energy left of the right side's, a relative length. */
const TOLERANCE: number = 1e-9;
