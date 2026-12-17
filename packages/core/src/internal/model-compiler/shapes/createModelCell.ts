import type {
  IAutoMovieCompiledModel,
  IAutoMovieMeshGeometry,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { buildPolyhedron } from "../../mesh-building/buildPolyhedron";
import { hullFacesMass } from "../../physical-mass-properties/hullFacesMass";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";

/**
 * The convex hull of corners as one solid, whose faces, mass and collider come
 * from one hull.
 *
 * @throws {Error} If the corners span no volume.
 */
export function createModelCell(
  points: readonly IAutoMovieVector3[],
): IModelSolid {
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    buildPhysicalHullFaces(points);
  const mass: IAutoMoviePhysicalHullMass.IResult = hullFacesMass(hull);
  const geometry: IAutoMovieMeshGeometry = {
    type: "mesh",
    mesh: buildPolyhedron(
      hull.faces.map(
        (face: IAutoMoviePhysicalHullFaces.IFace): IAutoMovieVector3[] =>
          face.loop,
      ),
    ),
  };
  const cell: IAutoMovieCompiledModel.ICell = {
    points,
    geometry,
    hull,
    volume: mass.volume,
    centroid: mass.centerOfMass,
    unit: mass.inertia,
    inertiaRotation: mass.inertiaRotation,
  };
  return {
    geometry,
    cell,
    local: MODEL_ORIGIN,
    volume: cell.volume,
    centroid: cell.centroid,
    unit: cell.unit,
    inertiaRotation: cell.inertiaRotation,
  };
}
