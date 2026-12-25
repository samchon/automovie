import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSurfacePatch } from "../../geometry/surface/IAutoMovieSurfacePatch";
import { readPatchEdges } from "./readPatchEdges";
import { atan2Binary64 } from "../binary64/binary64Operations";

/**
 * Lay a first triangulation between closed boundaries, through their points
 * alone.
 *
 * Several boundaries become one closed polygon by running to and back along the
 * shortest segments that connect them, a minimum spanning tree over the
 * boundaries. Among the triangulations of that polygon the one of least bending
 * is taken, by dynamic programming over its sub-polygons: each edge adds
 * `3 fold^2 length^2 / area` with the area of its two faces, the bending energy
 * of a folded sheet (Grinspun, Hirani, Desbrun and Schroeder, Discrete shells,
 * SCA 2003), and the area over the square of the extent settles what a flat
 * patch leaves open (Liepa,
 * Filling holes in meshes, SGP 2003, whose programme minimizes the greatest fold,
 * after Barequet and Sharir, Filling gaps in the boundary of a polyhedron, CAGD
 * 12, 1995). Beside a boundary whose neighbour's normals are known the fold is
 * measured against them, so a tube is continued and not capped.
 *
 * @returns Triangle indices over the boundaries' points in their order, or null
 *   when no such triangulation is an oriented surface.
 */
export function spanPatchBoundaries(
  boundaries: readonly (readonly IAutoMovieSurfacePatch.IBoundarySegment[])[],
): number[] | null {
  const segments: IAutoMovieSurfacePatch.IBoundarySegment[] = boundaries.flat();
  const points: AutoMovieVector3Tuple[] = segments.map((s) => s.start);
  const step: number = Math.max(1, Math.ceil(points.length / SPAN_POINTS));

  // Coarse loops of point indices, each with at least three corners.
  let first: number = 0;
  const between: Map<number, number[]> = new Map();
  const loops: number[][] = boundaries.map((loop): number[] => {
    const stride: number = Math.min(step, Math.floor(loop.length / 3));
    const out: number[] = [];
    for (let i: number = 0; i < loop.length; ++i)
      if (i % stride === 0) {
        out.push(first + i);
        between.set(first + i, []);
      } else between.get(out.at(-1)!)!.push(first + i);
    first += loop.length;
    return out;
  });
  const next: Map<number, number> = new Map();
  for (const loop of loops)
    loop.forEach((v, i): void => {
      next.set(v, loop[(i + 1) % loop.length]!);
    });

  // Join the loops one by one at the nearest pair of points.
  let polygon: number[] = loops[0]!;
  const waiting: Set<number> = new Set(loops.keys());
  waiting.delete(0);
  while (waiting.size > 0) {
    let best: { distance: number; at: number; loop: number; from: number } = {
      distance: Infinity,
      at: 0,
      loop: 0,
      from: 0,
    };
    for (const loop of waiting)
      for (let at: number = 0; at < polygon.length; ++at)
        for (let from: number = 0; from < loops[loop]!.length; ++from) {
          const distance: number = Vector.distance(
            points[polygon[at]!]!,
            points[loops[loop]![from]!]!,
          );
          if (distance < best.distance) best = { distance, at, loop, from };
        }
    const added: number[] = loops[best.loop]!;
    polygon = [
      ...polygon.slice(0, best.at + 1),
      ...added.slice(best.from),
      ...added.slice(0, best.from + 1),
      ...polygon.slice(best.at),
    ];
    waiting.delete(best.loop);
  }

  // The best triangulation of every run i..k of the polygon.
  const n: number = polygon.length;
  const cost: Float64Array = new Float64Array(n * n);
  const split: Int32Array = new Int32Array(n * n).fill(-1);
  // Each bridge repeats its ends in the polygon. Two diagonals incident
  // on different copies of the same vertex can become one edge on the
  // surface, giving it four faces. Track just those diagonals in each run.
  const repeated: Set<number> = new Set();
  const contour: Set<number> = new Set();
  const diagonals: (Set<number> | undefined)[] = [];
  function edge(a: number, b: number): number {
    return Math.min(a, b) * points.length + Math.max(a, b);
  }
  function shareEdge(lhs: Set<number>, rhs: Set<number>): boolean {
    for (const item of lhs) if (rhs.has(item)) return true;
    return false;
  }
  for (let i: number = 0; i < n; ++i) {
    const v: number = polygon[i]!;
    if (polygon.indexOf(v) !== i) repeated.add(v);
    contour.add(edge(v, polygon[(i + 1) % n]!));
  }
  const facing: (AutoMovieVector3Tuple | null)[] = new Array<null>(n * n).fill(
    null,
  );
  for (let i: number = 0; i < n; ++i) {
    const j: number = (i + 1) % n;
    if (next.get(polygon[i]!) !== polygon[j]) continue;
    const normals = segments[polygon[i]!]!.neighbour?.normals;
    if (normals === undefined) continue;
    // The neighbour's face is a vector without area: the edge's energy then
    // counts the area of the patch's own face alone.
    const mean: AutoMovieVector3Tuple = Vector.scale(
      Vector.add(normals[0], normals[1]),
      Number.EPSILON *
        Vector.distance(points[polygon[i]!]!, points[polygon[j]!]!) ** 2,
    );
    // The closing side of the polygon is stored as the run from first to last.
    if (j === 0) facing[0 * n + (n - 1)] = mean;
    else facing[i * n + j] = mean;
  }
  const closing: AutoMovieVector3Tuple | null = facing[n - 1]!;
  const extent: number = Math.max(
    ...points.map((p) => Vector.distance(p, points[0]!)),
  );
  /** Bending energy of the edge between two faces, given their area vectors. */
  function fold(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple | null,
    from: number,
    to: number,
  ): number {
    if (b === null) return 0;
    const angle: number = atan2Binary64(
      Vector.norm(Vector.cross(a, b)),
      Vector.dot(a, b),
    );
    const length: number = Vector.distance(points[from]!, points[to]!);
    return (
      (6 * angle * angle * length * length) / (Vector.norm(a) + Vector.norm(b))
    );
  }
  for (let span: number = 2; span < n; ++span)
    for (let i: number = 0; i + span < n; ++i) {
      const k: number = i + span;
      const chord: number | undefined =
        span !== n - 1 && (repeated.has(polygon[i]!) || repeated.has(polygon[k]!))
          ? edge(polygon[i]!, polygon[k]!)
          : undefined;
      if (chord !== undefined && contour.has(chord)) {
        cost[i * n + k] = Infinity;
        continue;
      }
      let least: number = Infinity;
      let normal: AutoMovieVector3Tuple | null = null;
      for (let m: number = i + 1; m < k; ++m) {
        const [a, b, c]: number[] = [polygon[i]!, polygon[m]!, polygon[k]!];
        if (a === b || b === c || c === a) continue;
        const left: number = i * n + m;
        const right: number = m * n + k;
        if (cost[left]! + cost[right]! >= least) continue;
        const cross: AutoMovieVector3Tuple = Vector.cross(
          Vector.sub(points[b!]!, points[a!]!),
          Vector.sub(points[c!]!, points[a!]!),
        );
        const twice: number = Vector.norm(cross);
        // A triangle without area can carry no surface.
        if (twice === 0) continue;
        let bend: number =
          cost[left]! +
          cost[right]! +
          fold(cross, facing[left]!, a!, b!) +
          fold(cross, facing[right]!, b!, c!) +
          twice / 2 / (extent * extent);
        if (span === n - 1) bend += fold(cross, closing, c!, a!);
        if (bend < least) {
          const lhs: Set<number> | undefined = diagonals[left];
          const rhs: Set<number> | undefined = diagonals[right];
          if (chord !== undefined && (lhs?.has(chord) || rhs?.has(chord)))
            continue;
          if (lhs !== undefined && rhs !== undefined && shareEdge(lhs, rhs))
            continue;
          least = bend;
          normal = cross;
          split[i * n + k] = m;
        }
      }
      cost[i * n + k] = least;
      facing[i * n + k] = normal;
      const cut: number = split[i * n + k]!;
      if (cut >= 0 && repeated.size > 0) {
        const lhs: Set<number> | undefined = diagonals[i * n + cut];
        const rhs: Set<number> | undefined = diagonals[cut * n + k];
        if (chord !== undefined || lhs !== undefined || rhs !== undefined) {
          const used: Set<number> = new Set(lhs);
          if (rhs !== undefined) for (const item of rhs) used.add(item);
          if (chord !== undefined) used.add(chord);
          diagonals[i * n + k] = used;
        }
      }
    }
  if (cost[n - 1] === Infinity) return null;

  // Read the triangles back.
  const triangles: number[] = [];
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length > 0) {
    const [i, k]: [number, number] = stack.pop()!;
    if (k - i < 2) continue;
    const m: number = split[i * n + k]!;
    triangles.push(polygon[i]!, polygon[m]!, polygon[k]!);
    stack.push([i, m], [m, k]);
  }

  // Put the passed-over points back: the one triangle on their side becomes a
  // fan from its opposite corner.
  for (const [from, passed] of between) {
    if (passed.length === 0) continue;
    const to: number = next.get(from)!;
    let at: number = 0;
    while (
      triangles[at] !== from ||
      triangles[at - (at %
      3) +
      ((at +
      1) %
      3)] !== to
    )
      ++at;
    const t: number = at - (at % 3);
    const tip: number = triangles[t + ((at + 2) % 3)]!;
    const run: number[] = [from, ...passed, to];
    triangles.splice(
      t,
      3,
      ...run.slice(1).flatMap((v, i): number[] => [run[i]!, v, tip]),
    );
  }
  return readPatchEdges(triangles, points.length) === null ? null : triangles;
}

/** Boundary points that the first triangulation reads. Its cost grows with their cube. */
const SPAN_POINTS: number = 160;
