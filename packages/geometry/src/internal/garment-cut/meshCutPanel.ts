import type {
  AutoMovieVector2Tuple,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refinePlanarMesh } from "../planar-refinement/refinePlanarMesh";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import type { ICutMesh } from "./ICutMesh";
import { cutInnerEdges } from "./cutInnerEdges";

/**
 * GarmentCode d449629979, BoxMesh.gen_panel_mesh. A constrained Delaunay
 * mesh keeps every seam station in place. A lattice fills the interior, so long
 * ears cannot generate slivers inside cloth thickness.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): the mesh
 * of a panel
 * @param panel Name of the piece, for what is told of it.
 * @param loops Stations of the outline, then of the rim of each hole in it.
 * @param near Metres within which two stations share one vertex.
 * @param lines Lines drawn on the piece, which the faces never cross.
 * @throws RangeError when the outline crosses itself, two stations lie at one place or
 *   a line crosses another without a shared point.
 */
export function meshCutPanel(
  panel: string,
  loops: readonly (readonly IAutoMovieVector2[])[],
  near: number,
  spacing?: number,
  lines: readonly (readonly IAutoMovieVector2[])[] = [],
): ICutMesh {
  const failure: string | null = planarRingFailure(loops[0]!, panel);
  if (failure) throw new RangeError(failure);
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
    loops.flatMap((loop) => {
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
  // The filling appends its own points to those of the outline and the lines.
  const faces = spacing
    ? refinePlanarMesh(points, plan.triangles, spacing, plan.held)
    : plan.triangles;
  return {
    points,
    faces,
    edges: inner.edges.map((edges, i) => [...edges, ...inner.borders[i]!]),
    places: inner.places,
  };
}
