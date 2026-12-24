import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { incircleSolidChart } from "../solid-chart-mesh/incircleSolidChart";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";

/**
 * Fill a constrained Delaunay triangulation with a triangular lattice, so that
 * its outline keeps every vertex and gains none.
 *
 * Humanoit ab8ca9cf, `src/clothing/pattern-mesh.js` `triangulate`: take the
 * points of a lattice whose rows stand `sqrt(3) / 2` spacings apart, leave out those
 * outside the piece or too close to a drawn line, put each into the face that
 * holds it, and flip the edges around it until none is worse than its other
 * diagonal. The source judges by tolerances. The predicates here are exact, so
 * the flips end and leave a Delaunay mesh.
 *
 * Between lattice points an edge is one spacing long. Along a straight side whose
 * corners stand at most a spacing apart it is shorter than 1.87 spacings: a circle
 * without a vertex, centred `d` from the side, is no wider than the way to the
 * side's nearest corner, `sqrt(d² + 1/4)`, nor than the way to the nearest lattice
 * point that is kept, `1 / sqrt(3) + (0.56 + 1 / sqrt(3) - d)`.
 *
 * @param points Corners of the triangulation. The filling appends its own.
 * @param triangles Counterclockwise Delaunay triples. Every edge that only one
 *   of them has belongs to the outline.
 * @param spacing Distance between lattice points.
 * @param held Edges inside the outline that stay whole. The lattice keeps clear
 *   of them as it does of the outline.
 * @returns The filled triples.
 */
export function refinePlanarMesh(
  points: AutoMovieVector2Tuple[],
  triangles: readonly (readonly [number, number, number])[],
  spacing: number,
  held: readonly (readonly [number, number])[] = [],
): [number, number, number][] {
  if (!(spacing > 0)) throw new RangeError("Expected a positive spacing.");
  /** The corner across each directed edge. An edge of the outline has no reverse. */
  const across: Map<number, number> = new Map();
  for (const [a, b, c] of triangles) put(a, b, c);
  const fixed: Set<number> = new Set(
    held.flatMap(([a, b]) => [side(a, b), side(b, a)]),
  );
  const outline: [AutoMovieVector2Tuple, AutoMovieVector2Tuple][] = [];
  for (const edge of across.keys()) {
    const [a, b] = ends(edge);
    if (!across.has(side(b, a))) outline.push([points[a]!, points[b]!]);
  }
  const lines: [AutoMovieVector2Tuple, AutoMovieVector2Tuple][] = [
    ...outline,
    ...held.map(([a, b]): [AutoMovieVector2Tuple, AutoMovieVector2Tuple] => [points[a]!, points[b]!]),
  ];
  if (!outline.length) return [];
  // A point that stands alone, such as a button's, keeps the lattice off as a line does.
  const drawn: Set<AutoMovieVector2Tuple> = new Set(lines.flat());
  for (const v of new Set(triangles.flat()))
    if (!drawn.has(points[v]!)) lines.push([points[v]!, points[v]!]);

  const reach: number = CLEARANCE * spacing;
  const left: number = outline.reduce(
    (least, [a]) => Math.min(least, a[0]),
    Infinity,
  );
  const right: number = outline.reduce(
    (most, [a]) => Math.max(most, a[0]),
    -Infinity,
  );
  const low: number = outline.reduce(
    (least, [a]) => Math.min(least, a[1]),
    Infinity,
  );
  const high: number = outline.reduce(
    (most, [a]) => Math.max(most, a[1]),
    -Infinity,
  );
  const rise: number = spacing * Math.sqrt(0.75);
  let last: number = across.keys().next().value!;
  for (let row: number = 1; low + row * rise < high; ++row) {
    const y: number = low + row * rise;
    const near = lines.filter(
      ([a, b]) => Math.min(a[1], b[1]) <= y + reach && Math.max(a[1], b[1]) >= y - reach,
    );
    const crossings: number[] = outline
      .filter(([a, b]) => a[1] > y !== b[1] > y)
      .map(([a, b]) => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
      .sort((p, q) => p - q);
    let passed: number = 0;
    for (
      let column: number = 1;
      left + (column -
      0.5) * spacing < right;
      ++column
    ) {
      const p: AutoMovieVector2Tuple = [
        left + (column - (row % 2) / 2) * spacing,
        y,
      ];
      while (passed < crossings.length && crossings[passed]! <= p[0]) ++passed;
      if (passed % 2 === 1 && near.every(([a, b]) => gap(p, a, b) >= reach))
        insert(p);
    }
  }
  const faces: [number, number, number][] = [];
  for (const [edge, c] of across) {
    const [a, b] = ends(edge);
    if (a < b && a < c) faces.push([a, b, c]);
  }
  return faces;

  function put(a: number, b: number, c: number): void {
    across.set(side(a, b), c);
    across.set(side(b, c), a);
    across.set(side(c, a), b);
  }
  function drop(a: number, b: number, c: number): void {
    across.delete(side(a, b));
    across.delete(side(b, c));
    across.delete(side(c, a));
  }
  /** Which side of an edge a point is on, positive on the left. */
  function turn(a: number, b: number, p: AutoMovieVector2Tuple): number {
    return orientSolidChart(points[a]!, points[b]!, p);
  }
  /** Walk to the face that holds a point. A walk that leaves a concave piece is replaced by a search. */
  function locate(
    p: AutoMovieVector2Tuple,
  ): [number, number, number] | undefined {
    let edge: number = last;
    for (let step: number = 0; step < across.size; ++step) {
      const [a, b] = ends(edge);
      const c: number | undefined = across.get(edge);
      if (c === undefined) break;
      if (turn(a, b, p) < 0) edge = side(b, a);
      else if (turn(b, c, p) < 0) edge = side(c, b);
      else if (turn(c, a, p) < 0) edge = side(a, c);
      else return [a, b, c];
    }
    for (const [candidate, c] of across) {
      const [a, b] = ends(candidate);
      if (
        a < b &&
        a < c &&
        turn(a, b, p) >= 0 &&
        turn(b, c, p) >= 0 &&
        turn(c, a, p) >= 0
      )
        return [a, b, c];
    }
    return undefined;
  }
  function insert(p: AutoMovieVector2Tuple): void {
    const face = locate(p);
    if (!face) return;
    const [a, b, c] = face;
    const v: number = points.push(p) - 1;
    const on: number = [turn(a, b, p), turn(b, c, p), turn(c, a, p)].indexOf(0);
    drop(a, b, c);
    if (on < 0) {
      put(a, b, v);
      put(b, c, v);
      put(c, a, v);
      flip([side(a, b), side(b, c), side(c, a)]);
    } else {
      // The clearance leaves only an inner edge that may be cut.
      const i: number = face[on]!;
      const j: number = face[(on + 1) % 3]!;
      const k: number = face[(on + 2) % 3]!;
      const l: number = across.get(side(j, i))!;
      drop(j, i, l);
      put(j, k, v);
      put(k, i, v);
      put(i, l, v);
      put(l, j, v);
      flip([side(j, k), side(k, i), side(i, l), side(l, j)]);
    }
    last =
      across.has(last) ? last : [side(v, a), side(v, b), side(v, c)].find((
      edge,
    ) => across.has(edge))!;
  }
  function flip(queue: number[]): void {
    while (queue.length) {
      const edge: number = queue.pop()!;
      const [a, b] = ends(edge);
      const c: number | undefined = across.get(edge);
      const d: number | undefined = across.get(side(b, a));
      if (c === undefined || d === undefined || fixed.has(edge)) continue;
      if (
        incircleSolidChart(points[a]!, points[b]!, points[c]!, points[d]!) <=
        0
      )
        continue;
      drop(a, b, c);
      drop(b, a, d);
      put(c, d, b);
      put(d, c, a);
      queue.push(side(b, c), side(c, a), side(a, d), side(d, b));
    }
  }
}

/** Least distance of a lattice point from a drawn line or point, as a share of the spacing. The source's value. */
const CLEARANCE: number = 0.56;

/** More vertices than an array of faces could join. Keeps the key of an edge an exact integer. */
const STRIDE: number = 0x400_0000;

function side(a: number, b: number): number {
  return a * STRIDE + b;
}

function ends(edge: number): [number, number] {
  return [Math.floor(edge / STRIDE), edge % STRIDE];
}

/** Distance from a point to a segment. */
function gap(
  p: AutoMovieVector2Tuple,
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
): number {
  const x: number = b[0] - a[0];
  const y: number = b[1] - a[1];
  const along: number = ((p[0] -
    a[0]) * x +
    (p[1] -
    a[1]) * y) /
    (x * x + y * y ||
    1);
  const t: number = Math.min(1, Math.max(0, along));
  return Math.hypot(a[0] + t * x - p[0], a[1] + t * y - p[1]);
}
