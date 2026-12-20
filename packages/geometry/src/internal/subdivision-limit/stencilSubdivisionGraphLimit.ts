import type { IAutoMovieSubdivisionStencil } from "@automovie/interface";

/**
 * Smooth and boundary Catmull-Clark limit stencils for a consistently wound
 * quad cage, without authored creases.
 *
 * Interior vertices use `(n^2 V + 4 sum(E) + sum(D)) / (n(n+5))` of the
 * Halstead-Kass-DeRose masks; boundary vertices follow the cubic B-spline
 * `(E0 + 4 V + E1) / 6` rule. `stencilSubdivisionLimit` delegates here for
 * cages without creases.
 */
export function stencilSubdivisionGraphLimit(
  faces: ReadonlyArray<readonly number[]>,
  count: number,
): IAutoMovieSubdivisionStencil {
  // edge neighbours and quad diagonals of each vertex, and its boundary neighbours
  const edges: Array<Set<number>> = Array.from(
    { length: count },
    (): Set<number> => new Set(),
  );
  const diagonals: number[][] = Array.from(
    { length: count },
    (): number[] => [],
  );
  const valence: number[] = new Array<number>(count).fill(0);
  const directed: Map<string, number> = new Map();
  faces.forEach((face: readonly number[], f: number): void => {
    if (face.length !== 4) throw new Error(`fit face ${f} is not a quad`);
    // Every corner is checked before any edge reads its far end.
    for (const a of face)
      if (a < 0 || a >= count)
        throw new Error(`fit face ${f} names vertex ${a} out of range`);
    for (let k: number = 0; k < 4; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % 4]!;
      const d: number = face[(k + 2) % 4]!;
      edges[a]!.add(b);
      edges[b]!.add(a);
      diagonals[a]!.push(d);
      ++valence[a]!;
      directed.set(`${a},${b}`, (directed.get(`${a},${b}`) ?? 0) + 1);
    }
  });
  const boundary: number[][] = Array.from(
    { length: count },
    (): number[] => [],
  );
  for (const key of directed.keys()) {
    const [a, b] = key.split(",").map(Number) as [number, number];
    if (!directed.has(`${b},${a}`)) {
      boundary[a]!.push(b);
      boundary[b]!.push(a);
    }
  }
  const indices: number[] = [];
  const weights: number[] = [];
  const offsets: Int32Array = new Int32Array(count + 1);
  for (let i: number = 0; i < count; ++i) {
    if (valence[i] === 0) throw new Error(`fit vertex ${i} belongs to no face`);
    const b: number[] = boundary[i]!;
    if (b.length === 2) {
      indices.push(b[0]!, i, b[1]!);
      weights.push(1 / 6, 4 / 6, 1 / 6);
    } else if (b.length === 0) {
      const n: number = valence[i]!;
      const scale: number = 1 / (n * (n + 5));
      indices.push(i);
      weights.push(n * n * scale);
      for (const e of edges[i]!) {
        indices.push(e);
        weights.push(4 * scale);
      }
      for (const d of diagonals[i]!) {
        indices.push(d);
        weights.push(scale);
      }
    } else throw new Error(`fit vertex ${i} has ${b.length} boundary edges`);
    offsets[i + 1] = indices.length;
  }
  return {
    count,
    offsets,
    indices: Int32Array.from(indices),
    weights: Float64Array.from(weights),
  };
}
