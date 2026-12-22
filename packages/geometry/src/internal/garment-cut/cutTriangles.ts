import type { AutoMovieVector2Tuple, IAutoMovieVector2 } from "@automovie/interface";

import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { refinePlanarMesh } from "../planar-refinement/refinePlanarMesh";
import { solidMeshPlanTriangulate } from "../solid-mesh/solidMeshPlanTriangulate";
import { earClip } from "../planar-region/earClip";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { cutInnerEdges } from "./cutInnerEdges";

/**
 * GarmentCode d449629979, BoxMesh.gen_panel_mesh. A constrained Delaunay
 * mesh keeps every seam station in place. Refine the interior by shape as
 * well as length so long ears cannot generate slivers inside cloth thickness.
 *
 * @param lines Lines drawn on the piece, which the faces never cross.
 * @returns The edges of each line as pairs of draw vertices, on the piece's
 *   outline too, and the draw vertex at each point of a line, or -1 where a dart
 *   leaves no cloth.
 */
export function cutTriangles(
  ring: number[],
  flat: IAutoMovieVector2[],
  panels: string[],
  indices: number[],
  spacing?: number,
  lines: readonly (readonly IAutoMovieVector2[])[] = [],
): { edges: [number, number][][]; places: number[][] } {
  const failure: string | null = planarRingFailure(ring.map((i: number): IAutoMovieVector2 => flat[i]!), panels[ring[0]!]!);
  if (failure) throw new RangeError(failure);
  if (!spacing && !lines.length) {
    for (const index of earClip(flat, ring)) indices.push(index);
    return { edges: [], places: [] };
  }
  const outline = ring.map((i) => flat[i]!);
  const inner = cutInnerEdges(outline, lines, spacing);
  const points: AutoMovieVector2Tuple[] = inner.points.map(({ x, y }) => [x, y]);
  const held: Map<string, [number, number]> = new Map();
  for (const [a, b] of inner.edges.flat()) held.set(a < b ? `${a}:${b}` : `${b}:${a}`, [a, b]);
  const plan = solidMeshPlanTriangulate(
    new Map(points.entries()),
    [
      ...outline.map((_, i) => ({ a: i, b: (i + 1) % ring.length, turn: 0 })),
      ...Array.from(held.values(), ([a, b]) => ({ a, b, turn: 0 })),
    ],
    (x, y) => pointInPlanarRing({ x, y }, outline),
  );
  if (!plan.success) throw new RangeError(plan.errors.map(({ reason }) => reason).join(" "));
  const drawn = plan.value.triangles.map(({ vertices }) => vertices);
  const faces = spacing ? refinePlanarMesh(points, drawn, 1.43 * spacing, [...held.values()]) : drawn;
  const offset: number = flat.length - ring.length;
  const draw = (vertex: number): number => vertex < ring.length ? ring[vertex]! : offset + vertex;
  for (const [x, y] of points.slice(ring.length)) {
    flat.push({ x, y });
    panels.push(panels[ring[0]!]!);
  }
  for (const face of faces)
    for (const vertex of face) indices.push(draw(vertex));
  return {
    edges: inner.edges.map((edges, i) =>
      [...edges, ...inner.borders[i]!].map(([a, b]): [number, number] => [draw(a), draw(b)])),
    places: inner.places.map((places) => places.map((vertex) => vertex < 0 ? -1 : draw(vertex))),
  };
}
