import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IPlanarMesh } from "../planar-triangulation/IPlanarMesh";
import { createPlanarMesh } from "../planar-triangulation/createPlanarMesh";
import { planarEdgeEnds } from "../planar-triangulation/planarEdgeEnds";
import { planarEdgeKey } from "../planar-triangulation/planarEdgeKey";

/**
 * Fill a constrained Delaunay triangulation with a triangular lattice, so that
 * its outline keeps every vertex and gains none.
 *
 * Take the points of a lattice whose rows stand `sqrt(3) / 2` spacings apart, leave
 * out those outside the piece or too close to a drawn line, put each into the face
 * that holds it, and flip the edges around it until none is worse than its other
 * diagonal. The predicates are exact, so the flips end and leave a Delaunay mesh.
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
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the lattice and its filling.
 */
export function refinePlanarMesh(
  points: AutoMovieVector2Tuple[],
  triangles: readonly (readonly [number, number, number])[],
  spacing: number,
  held: readonly (readonly [number, number])[] = [],
): [number, number, number][] {
  if (!(spacing > 0)) throw new RangeError("Expected a positive spacing.");
  const mesh: IPlanarMesh = createPlanarMesh(points);
  for (const [a, b, c] of triangles) mesh.put(a, b, c);
  for (const [a, b] of held)
    mesh.fixed.add(planarEdgeKey(a, b)).add(planarEdgeKey(b, a));
  const outline: [AutoMovieVector2Tuple, AutoMovieVector2Tuple][] = [];
  for (const edge of mesh.across.keys()) {
    const [a, b] = planarEdgeEnds(edge);
    if (!mesh.across.has(planarEdgeKey(b, a)))
      outline.push([points[a]!, points[b]!]);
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
      if (passed % 2 === 1 && near.every(([a, b]) => gap(p, a, b) >= reach)) {
        points.push(p);
        if (!mesh.insert(points.length - 1)) points.pop();
      }
    }
  }
  const faces: [number, number, number][] = [];
  for (const [edge, c] of mesh.across) {
    const [a, b] = planarEdgeEnds(edge);
    if (a < b && a < c) faces.push([a, b, c]);
  }
  return faces;
}

/** Least distance of a lattice point from a drawn line or point, as a share of the spacing. The source's value. */
const CLEARANCE: number = 0.56;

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
  return hypotBinary64(a[0] + t * x - p[0], a[1] + t * y - p[1]);
}
