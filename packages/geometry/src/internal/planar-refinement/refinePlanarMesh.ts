import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";
import { incircleSolidChart } from "../solid-chart-mesh/incircleSolidChart";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";

/** Squared sine of the smallest angle a face may have, the source's default. */
const SHAPE: number = 0.125;

/**
 * Refine a constrained Delaunay triangulation by its faces alone, so that its
 * outline keeps every vertex and gains none.
 *
 * CGAL 172aae39f2, `Delaunay_mesher_no_edge_refinement_2` with
 * `Delaunay_mesh_size_criteria_2` (method only): take the worst face, first by
 * its longest edge beyond the bound, then by its smallest angle
 * (`Quality::operator<`). Walk from it to its circumcentre and insert that by retriangulating the faces
 * whose circumcircles hold it (`Refine_faces_base::conflicts_zone_impl` and
 * `insert_impl`). Drop the face instead when the centre lies outside every face or
 * stands in the diametral circle of an outline edge of that zone
 * (`Do_not_refine_edges::test_point_conflict_from_superior_impl`).
 *
 * @param points Corners of the triangulation. The refinement appends its own.
 * @param triangles Counterclockwise Delaunay triples. Every edge that only one
 *   of them has belongs to the outline.
 * @param size Length no edge should exceed. Faces at the outline can keep a
 *   longer one.
 * @param held Edges inside the outline that stay whole. The faces on either
 *   side are refined as if each lay at an outline of its own.
 * @returns The refined triples.
 */
export function refinePlanarMesh(
  points: AutoMovieVector2Tuple[],
  triangles: readonly (readonly [number, number, number])[],
  size: number,
  held: readonly (readonly [number, number])[] = [],
): [number, number, number][] {
  if (size <= 0)
    throw new RangeError("Expected a positive edge length.");
  const kept: Set<string> = new Set(held.flatMap(([a, b]) => [`${a}:${b}`, `${b}:${a}`]));
  const faces: [number, number, number][] = triangles.map((t) => [...t]);
  /** The face across each side from corner `k` to the next, or -1 at the outline and at a held edge. */
  const across: [number, number, number][] = faces.map(() => [-1, -1, -1]);
  const sides: Map<string, [number, number]> = new Map();
  for (const [f, face] of faces.entries())
    for (let k: number = 0; k < 3; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % 3]!;
      sides.set(`${a}:${b}`, [f, k]);
      const twin: [number, number] | undefined = sides.get(`${b}:${a}`);
      if (!twin || kept.has(`${a}:${b}`)) continue;
      across[f]![k] = twin[0];
      across[twin[0]]![twin[1]] = f;
    }
  /** A bad face as it was judged. A face drawn again has a later judgement. */
  interface IBadFace {
    face: number;
    age: number;
    /** Longest squared edge over the bound. */
    length: number;
    /** Squared sine of the least angle. */
    sine: number;
  }
  const ages: number[] = [];
  const bad = createBinaryMinHeap<IBadFace>((f, g) =>
    f.length > 1 || g.length > 1 ? f.length > g.length : f.sine < g.sine);
  faces.forEach((_, f) => judge(f));

  function judge(f: number): void {
    const [a, b, c] = faces[f]!.map((v) => points[v]!) as [
      AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple,
    ];
    const squares: number[] = [gap(a, b), gap(b, c), gap(c, a)]
      .sort((x, y) => y - x);
    const area: number =
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const length: number = squares[0]! / (size * size);
    const sine: number = length > 1 ? 1 : area * area / (squares[0]! * squares[1]!);
    const age: number = (ages[f] ?? 0) + 1;
    ages[f] = age;
    // `compute_new_bad_faces`: a face four floating-point steps wide stays.
    const tiny: boolean = [0, 1].every((k) => {
      const least: number = Math.min(a[k]!, b[k]!, c[k]!);
      return Math.max(a[k]!, b[k]!, c[k]!) <= least + 4 * Number.EPSILON * Math.abs(least);
    });
    if (!tiny && (length > 1 || sine < SHAPE))
      bad.push({ face: f, age, length, sine });
  }
  /** Walk from a face to the one that holds a point, or -1 past the outline. */
  function locate(from: number, p: AutoMovieVector2Tuple): number {
    let f: number = from;
    for (let step: number = 0; step <= faces.length; ++step) {
      const face: [number, number, number] = faces[f]!;
      const k: number = face.findIndex((v, j) =>
        orientSolidChart(points[v]!, points[face[(j + 1) % 3]!]!, p) < 0);
      if (k < 0) return f;
      f = across[f]![k]!;
      if (f < 0) return -1;
    }
    return -1;
  }
  function holds(f: number, p: AutoMovieVector2Tuple): boolean {
    const [a, b, c] = faces[f]!;
    return incircleSolidChart(points[a]!, points[b]!, points[c]!, p) > 0;
  }

  while (bad.size()) {
    const { face: next, age } = bad.pop();
    if (ages[next] !== age) continue;
    const p: AutoMovieVector2Tuple | null = circumcentre(
      ...(faces[next]!.map((v) => points[v]!) as [
        AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple,
      ]),
    );
    const home: number = p ? locate(next, p) : -1;
    if (!p || home < 0) continue;
    const zone: number[] = [home];
    const seen: Set<number> = new Set(zone);
    /** Rim of the zone: its side's ends, and the face and side beyond. */
    const rim: { a: number; b: number; beyond: number }[] = [];
    for (const f of zone)
      for (let k: number = 0; k < 3; ++k) {
        const beyond: number = across[f]![k]!;
        if (seen.has(beyond)) continue;
        if (beyond >= 0 && holds(beyond, p)) {
          seen.add(beyond);
          zone.push(beyond);
        } else
          rim.push({ a: faces[f]![k]!, b: faces[f]![(k + 1) % 3]!, beyond });
      }
    const encroached: boolean = rim.some(({ a, b, beyond }) =>
      beyond < 0 &&
      (points[a]![0] - p[0]) * (points[b]![0] - p[0]) +
        (points[a]![1] - p[1]) * (points[b]![1] - p[1]) < 0);
    if (encroached) continue;
    const centre: number = points.push(p) - 1;
    const slots: number[] = rim.map((_, i) => zone[i] ?? faces.length + i - zone.length);
    const starts: Map<number, number> = new Map(rim.map(({ a }, i) => [a, slots[i]!]));
    const ends: Map<number, number> = new Map(rim.map(({ b }, i) => [b, slots[i]!]));
    for (const [i, { a, b, beyond }] of rim.entries()) {
      const f: number = slots[i]!;
      if (beyond >= 0) {
        const k: number = faces[beyond]!.findIndex(
          (v, j) => v === b && faces[beyond]![(j + 1) % 3] === a,
        );
        across[beyond]![k] = f;
      }
      faces[f] = [a, b, centre];
      across[f] = [beyond, starts.get(b)!, ends.get(a)!];
    }
    for (const f of slots) judge(f);
  }
  return faces;
}

function gap(a: AutoMovieVector2Tuple, b: AutoMovieVector2Tuple): number {
  return (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
}

/** The centre of the circle through three points, or null when unrepresentable. */
function circumcentre(
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
  c: AutoMovieVector2Tuple,
): AutoMovieVector2Tuple | null {
  const bx: number = b[0] - a[0];
  const by: number = b[1] - a[1];
  const cx: number = c[0] - a[0];
  const cy: number = c[1] - a[1];
  const area: number = 2 * (bx * cy - by * cx);
  const b2: number = bx * bx + by * by;
  const c2: number = cx * cx + cy * cy;
  // Own squared edge lengths or determinant can overflow binary64.
  if (area === 0 || Math.abs(area) === Infinity || b2 === Infinity || c2 === Infinity)
    return null;
  const x: number = a[0] + (cy * b2 - by * c2) / area;
  const y: number = a[1] + (bx * c2 - cx * b2) / area;
  // Own division by near-zero area can overflow binary64.
  return Math.abs(x) !== Infinity && Math.abs(y) !== Infinity ? [x, y] : null;
}
