import type {
  AutoMovieVector2Tuple,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refinePlanarMesh } from "../planar-refinement/refinePlanarMesh";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import { cutInnerEdges } from "./cutInnerEdges";

/**
 * GarmentCode d449629979, BoxMesh.gen_panel_mesh. A constrained Delaunay
 * mesh keeps every seam station in place. A lattice fills the interior, so long
 * ears cannot generate slivers inside cloth thickness.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): the mesh
 * of a panel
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
  const panel: string = panels[ring[0]!]!;
  const failure: string | null = planarRingFailure(
    ring.map((i: number): IAutoMovieVector2 => flat[i]!),
    panel,
  );
  if (failure) throw new RangeError(failure);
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
  // A seam names its own stations, so two of them cannot count as one.
  if (new Set(points.map(String)).size < points.length)
    throw new RangeError(`Two stations of ${panel} lie at one place.`);
  let start: number = 0;
  const plan = triangulatePlanarGraph(
    points,
    rings.flatMap((loop) => {
      const from: number = start;
      start += loop.length;
      return loop.map(
        (_, i) => [from + i, from + (i + 1) % loop.length] as const,
      );
    }),
    [...held.values()],
  );
  if (plan.crossing) {
    const [one, other] = plan.crossing.map(
      ([a, b]) => `(${points[a]!.join(", ")}) to (${points[b]!.join(", ")})`,
    );
    throw new RangeError(
      `A line of ${panel} from ${one} crosses the one from ${other} without a shared point.`,
    );
  }
  const faces = spacing
    ? refinePlanarMesh(points, plan.triangles, spacing, plan.held)
    : plan.triangles;
  const offset: number = flat.length - base.length;
  const draw = (vertex: number): number => vertex < base.length
    ? base[vertex]!
    : offset + vertex;
  for (const [x, y] of points.slice(base.length)) {
    flat.push({ x, y });
    panels.push(panel);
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
