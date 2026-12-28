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
  const reach2: number = reach * reach;
  let left: number = Infinity;
  let right: number = -Infinity;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let i: number = 0; i < outline.length; ++i) {
    const a: AutoMovieVector2Tuple = outline[i]![0];
    if (a[0] < left) left = a[0];
    if (a[0] > right) right = a[0];
    if (a[1] < low) low = a[1];
    if (a[1] > high) high = a[1];
  }
  // Sort lines and outline edges once by lower y so each lattice row sweeps only active edges.
  const sortedLines = lines
    .map(([a, b]) => ({
      a,
      b,
      minX: Math.min(a[0], b[0]) - reach,
      maxX: Math.max(a[0], b[0]) + reach,
      minY: Math.min(a[1], b[1]),
      maxY: Math.max(a[1], b[1]),
    }))
    .sort((u, v) => u.minY - v.minY);
  const sortedOutline = outline
    .map(([a, b]) => ({
      a,
      b,
      minY: Math.min(a[1], b[1]),
      maxY: Math.max(a[1], b[1]),
    }))
    .filter((e) => e.minY < e.maxY)
    .sort((u, v) => u.minY - v.minY);
  const activeLines: typeof sortedLines = [];
  const activeOutline: typeof sortedOutline = [];
  let lineCursor: number = 0;
  let outlineCursor: number = 0;
  const rise: number = spacing * Math.sqrt(0.75);
  const crossings: number[] = [];

  for (let row: number = 1; low + row * rise < high; ++row) {
    const y: number = low + row * rise;
    const yPlusReach: number = y + reach;
    const yMinusReach: number = y - reach;
    while (lineCursor < sortedLines.length && sortedLines[lineCursor]!.minY <= yPlusReach) {
      const e = sortedLines[lineCursor++]!;
      if (e.maxY >= yMinusReach) activeLines.push(e);
    }
    let writeLine: number = 0;
    for (let i: number = 0; i < activeLines.length; ++i) {
      const e = activeLines[i]!;
      if (e.maxY >= yMinusReach) activeLines[writeLine++] = e;
    }
    activeLines.length = writeLine;

    while (outlineCursor < sortedOutline.length && sortedOutline[outlineCursor]!.minY < y) {
      const e = sortedOutline[outlineCursor++]!;
      if (e.maxY >= y) activeOutline.push(e);
    }
    let writeOut: number = 0;
    crossings.length = 0;
    for (let i: number = 0; i < activeOutline.length; ++i) {
      const e = activeOutline[i]!;
      if (e.maxY < y) continue;
      activeOutline[writeOut++] = e;
      if ((e.a[1] > y) !== (e.b[1] > y))
        crossings.push(e.a[0] + ((e.b[0] - e.a[0]) * (y - e.a[1])) / (e.b[1] - e.a[1]));
    }
    activeOutline.length = writeOut;
    crossings.sort((p, q) => p - q);

    let passed: number = 0;
    for (
      let column: number = 1;
      left + (column - 0.5) * spacing < right;
      ++column
    ) {
      const px: number = left + (column - (row % 2) / 2) * spacing;
      while (passed < crossings.length && crossings[passed]! <= px) ++passed;
      if (passed % 2 !== 1) continue;
      let clear: boolean = true;
      for (let i: number = 0; i < activeLines.length; ++i) {
        const line = activeLines[i]!;
        if (px < line.minX || px > line.maxX) continue;
        const dx: number = line.b[0] - line.a[0];
        const dy: number = line.b[1] - line.a[1];
        const len2: number = dx * dx + dy * dy;
        const t: number = len2 > 0
          ? Math.min(1, Math.max(0, ((px - line.a[0]) * dx + (y - line.a[1]) * dy) / len2))
          : 0;
        const gx: number = line.a[0] + t * dx - px;
        const gy: number = line.a[1] + t * dy - y;
        if (gx * gx + gy * gy < reach2 && hypotBinary64(gx, gy) < reach) {
          clear = false;
          break;
        }
      }
      if (clear) {
        points.push([px, y]);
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
