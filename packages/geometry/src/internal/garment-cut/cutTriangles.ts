import type {
  AutoMovieVector2Tuple,
  IAutoMovieVector2,
} from "@automovie/interface";

import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { refinePlanarMesh } from "../planar-refinement/refinePlanarMesh";
import { earClip } from "../planar-region/earClip";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { solidMeshPlanTriangulate } from "../solid-mesh/solidMeshPlanTriangulate";
import { cutInnerEdges } from "./cutInnerEdges";

/**
 * GarmentCode d449629979, BoxMesh.gen_panel_mesh. A constrained Delaunay
 * mesh keeps every seam station in place. A lattice fills the interior, so long
 * ears cannot generate slivers inside cloth thickness.
 *
 * @param rings Draw vertices of the outline, then of the rim of each hole in it.
 * @param near Metres within which two stations share one vertex.
 * @param lines Lines drawn on the piece, which the faces never cross.
 * @returns The edges of each line as pairs of draw vertices, on the piece's
 *   outline too, and the draw vertex at each point of a line, or -1 where a dart
 *   leaves no cloth.
 */
export function cutTriangles(
  rings: readonly number[][],
  flat: IAutoMovieVector2[],
  panels: string[],
  indices: number[],
  near: number,
  spacing?: number,
  lines: readonly (readonly IAutoMovieVector2[])[] = [],
): { edges: [number, number][][]; places: number[][] } {
  const ring: number[] = rings[0]!;
  const failure: string | null = planarRingFailure(
    ring.map((i: number): IAutoMovieVector2 => flat[i]!),
    panels[ring[0]!]!,
  );
  if (failure) throw new RangeError(failure);
  if (!spacing && !lines.length && rings.length === 1) {
    const triangles: number[] | null = earClip(flat, ring);
    if (!triangles)
      throw new RangeError(`The outline of ${panels[ring[0]!]!} crosses itself.`);
    for (const index of triangles) indices.push(index);
    return { edges: [], places: [] };
  }
  const base: number[] = rings.flat();
  const loops = rings.map((loop) => loop.map((i) => flat[i]!));
  const inner = cutInnerEdges(loops, lines, near, spacing);
  const points: AutoMovieVector2Tuple[] = inner.points.map(({ x, y }) => [
    x,
    y,
  ]);
  const held: Map<string, [number, number]> = new Map();
  for (const [a, b] of inner.edges.flat())
    held.set(a < b ? `${a}:${b}` : `${b}:${a}`, [a, b]);
  const plan = solidMeshPlanTriangulate(
    new Map(points.entries()),
    [
      ...rings.flatMap((loop, k) => {
        const start: number = rings.slice(0, k).reduce((count, { length }) => count + length, 0);
        return loop.map((_, i) => ({ a: start + i, b: start + (i + 1) % loop.length, turn: 0 }));
      }),
      ...Array.from(held.values(), ([a, b]) => ({ a, b, turn: 0 })),
    ],
    (x, y) => loops.reduce((inside, loop) => inside !== pointInPlanarRing({ x, y }, loop), false),
  );
  if (!plan.success)
    throw new RangeError(plan.errors.map(({ reason }) => reason).join(" "));
  const drawn = plan.value.triangles.map(({ vertices }) => vertices);
  const faces = spacing
    ? refinePlanarMesh(points, drawn, spacing, [...held.values()])
    : drawn;
  const offset: number = flat.length - base.length;
  const draw = (vertex: number): number => vertex < base.length
    ? base[vertex]!
    : offset + vertex;
  for (const [x, y] of points.slice(base.length)) {
    flat.push({ x, y });
    panels.push(panels[ring[0]!]!);
  }
  for (const face of faces)
    for (const vertex of face) indices.push(draw(vertex));
  return {
    edges: inner.edges.map((edges, i) =>
      [...edges, ...inner.borders[i]!].map(([a, b]): [number, number] => [
        draw(a),
        draw(b),
      ]),
    ),
    places: inner.places.map((places) =>
      places.map((vertex) => vertex < 0 ? -1 : draw(vertex)),
    ),
  };
}
