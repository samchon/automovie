import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { mergePhysicalHullPoints } from "../../convex-hull/physical-hull/mergePhysicalHullPoints";
import { buildPolyhedron } from "../../mesh-building/buildPolyhedron";
import { weldMeshCorners } from "../../mesh-topology/weldMeshCorners";
import { weightBoneHeat } from "../../skinning/weightBoneHeat";
import { dot } from "../../vectors/vector3/dot";
import type { IModelSkinMesh } from "./IModelSkinMesh";
import type { ModelSegment } from "./joinModelBars";

/**
 * Write the convex hull of several solids' corners as one surface that follows
 * bones by their heat.
 *
 * Blender's skin modifier covers parts that meet with one hull in the same way
 * (`MOD_skin.cc`, `build_hull`). Inside a convex surface, a vertex sees every
 * point of the interior.
 *
 * @param corners The solids' corners in the model at rest, metres.
 * @param bones The parts it follows, with both their ends.
 * @throws {Error} If the corners span no volume or no bone warms the surface.
 */
export function coverModelSolids(
  mesh: IModelSkinMesh,
  corners: readonly IAutoMovieVector3[],
  bones: readonly { part: string; axis: ModelSegment }[],
): void {
  const hull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(
    mergePhysicalHullPoints(corners),
  );
  if (hull.faces.length === 0)
    throw new Error("the parts it covers span no volume");
  const drawn: IAutoMovieMesh = buildPolyhedron(
    hull.faces.map(({ loop }): IAutoMovieVector3[] => loop),
  );
  const welded = weldMeshCorners(drawn, "cover", "exact-position");
  const vertices: IAutoMovieVector3[] = new Array(welded.identities);
  const places: number[] = new Array<number>(drawn.positions.length / 3);
  for (const [at, corner] of welded.corners.entries()) {
    const i: number = welded.indices[at]!;
    places[i] = corner;
    vertices[corner] = {
      x: drawn.positions[3 * i]!,
      y: drawn.positions[3 * i + 1]!,
      z: drawn.positions[3 * i + 2]!,
    };
  }
  const weights: number[][] = weightBoneHeat(
    vertices,
    welded.corners,
    bones.map(({ axis }): ModelSegment => axis),
    (_, point: IAutoMovieVector3): boolean =>
      hull.faces.every(
        ({ normal, offset }): boolean =>
          dot(normal, point) <= offset + hull.tolerance,
      ),
  );
  const base: number = mesh.positions.length / 3;
  for (const value of drawn.positions) mesh.positions.push(value);
  for (const value of drawn.normals!) mesh.normals.push(value);
  for (const index of drawn.indices!) mesh.indices.push(base + index);
  for (const place of places)
    mesh.influences.push(
      bones
        .map(({ part }, j: number) => ({ part, weight: weights[place]![j]! }))
        .filter(({ weight }): boolean => weight > 0),
    );
}
