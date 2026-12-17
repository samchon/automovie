import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { refinePlanarMesh } from "../planar-refinement/refinePlanarMesh";
import { solidMeshPlanTriangulate } from "../solid-mesh/solidMeshPlanTriangulate";
import type { ISewingMesh } from "./ISewingMesh";

/** Longest face edge over the outline's spacing, the source's figure. */
const EDGE: number = 1.43;

/**
 * Fill a panel with even faces and keep every outline vertex, which already has
 * its partner across a seam.
 *
 * GarmentCode d449629979, `pygarment/meshgen/boxmeshgen.py`,
 * `BoxMesh.gen_panel_mesh`: a constrained Delaunay triangulation of the outline,
 * refined with edges up to 1.43 times the resolution and no new vertex on the
 * outline.
 */
export function meshPanel(
  mesh: ISewingMesh,
  panel: string,
  ring: readonly number[],
  spacing: number,
  errors: IAutoMovieGeometryError[],
): void {
  const path: string = `panels[${panel}]`;
  const outline: IAutoMovieVector2[] = ring.map((v) => mesh.flat[v]!);
  if (!(measureDoubledPlanarArea(outline) > 0)) {
    errors.push(
      ...refuseGeometry("mesh", "Collapsed or reversed panel", { path }).errors,
    );
    return;
  }
  const points: AutoMovieVector2Tuple[] = outline.map(({ x, y }) => [x, y]);
  const plan = solidMeshPlanTriangulate(
    new Map(points.entries()),
    points.map((_, i) => ({ a: i, b: (i + 1) % points.length, turn: 0 })),
    (x, y) => pointInPlanarRing({ x, y }, outline),
  );
  if (!plan.success) {
    errors.push(...plan.errors.flatMap(({ reason }) =>
      refuseGeometry("mesh", reason, { path }).errors));
    return;
  }
  const faces: [number, number, number][] = refinePlanarMesh(
    points,
    plan.value.triangles.map(({ vertices }) => vertices),
    EDGE * spacing,
  );
  const offset: number = mesh.flat.length - ring.length;
  for (const [x, y] of points.slice(ring.length)) {
    mesh.flat.push({ x, y });
    mesh.panels.push(panel);
  }
  for (const face of faces)
    for (const v of face)
      mesh.indices.push(v < ring.length ? ring[v]! : offset + v);
}
