import type { AutoMovieVector2Tuple, IAutoMovieVector2 } from "@automovie/interface";

import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { refinePlanarMesh } from "../planar-refinement/refinePlanarMesh";
import { solidMeshPlanTriangulate } from "../solid-mesh/solidMeshPlanTriangulate";
import { earClip } from "../planar-region/earClip";
import { planarRingFailure } from "../planar-region/planarRingFailure";

/**
 * GarmentCode d449629979, BoxMesh.gen_panel_mesh. A constrained Delaunay
 * mesh keeps every seam station in place. Refine the interior by shape as
 * well as length so long ears cannot generate slivers inside cloth thickness.
 */
export function cutTriangles(
  ring: number[],
  flat: IAutoMovieVector2[],
  panels: string[],
  indices: number[],
  spacing?: number,
): void {
  const failure: string | null = planarRingFailure(ring.map((i: number): IAutoMovieVector2 => flat[i]!), panels[ring[0]!]!);
  if (failure) throw new RangeError(failure);
  if (!spacing) {
    for (const index of earClip(flat, ring)) indices.push(index);
    return;
  }
  const outline = ring.map((i) => flat[i]!);
  const points: AutoMovieVector2Tuple[] = outline.map(({ x, y }) => [x, y]);
  const plan = solidMeshPlanTriangulate(
    new Map(points.entries()),
    points.map((_, i) => ({ a: i, b: (i + 1) % points.length, turn: 0 })),
    (x, y) => pointInPlanarRing({ x, y }, outline),
  );
  if (!plan.success) throw new RangeError(plan.errors.map(({ reason }) => reason).join(" "));
  const faces = refinePlanarMesh(points, plan.value.triangles.map(({ vertices }) => vertices), 1.43 * spacing);
  const offset: number = flat.length - ring.length;
  for (const [x, y] of points.slice(ring.length)) {
    flat.push({ x, y });
    panels.push(panels[ring[0]!]!);
  }
  for (const face of faces)
    for (const vertex of face) indices.push(vertex < ring.length ? ring[vertex]! : offset + vertex);
}
