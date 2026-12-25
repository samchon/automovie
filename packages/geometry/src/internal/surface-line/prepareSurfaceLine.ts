import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { missGeometry } from "../geometry-result/missGeometry";
import { listMeshCorners } from "../surface-gap/listMeshCorners";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";
import { prepareConvexLine } from "./prepareConvexLine";
import { prepareGroundLine } from "./prepareGroundLine";
import { prepareTriangleLine } from "./prepareTriangleLine";

/**
 * Prepare a solid once for all lines that are met with it.
 *
 * A solid stands in the frame of its link. A ground states metres of the world, so its lines are
 * given in the world too.
 *
 * @returns The solid with what was wrong with it, and `null` only where nothing of it is a surface.
 * @reference Ericson (2004), "Real-Time Collision Detection", §§5.3, 6
 *   (ray/line intersection preparation over convex hulls, triangle meshes, and
 *   heightfield terrains).
 */
export function prepareSurfaceLine(
  solid: IAutoMovieRigSolid,
): IAutoMovieResult<ISurfaceLineBody, IAutoMovieGeometryError, ISurfaceLineBody | null> {
  if (solid.kind === "terrain")
    return { success: true, value: prepareGroundLine(solid.ground) };
  const errors: IAutoMovieGeometryError[] = [];
  const value: ISurfaceLineBody | null = read(solid);
  if (value === null)
    errors.push(missGeometry("surface", `Solid ${solid.id} has no face, so no line meets it.`, {
      path: "$input", value: solid.id, expected: "One triangle with an area, or a hull with a volume", fix: "Give the points that span the solid.",
    }));
  return value !== null && errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };

  function read(
    one: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
  ): ISurfaceLineBody | null {
    if (one.kind === "mesh") {
      const { corners } = listMeshCorners(
        one,
        (finding) => void errors.push(finding),
      );
      return corners.length === 0 ? null : prepareTriangleLine(corners);
    }
    return one.kind === "hull" && readPhysicalShapeHull(one).faces.length === 0
      ? null
      : prepareConvexLine(one);
  }
}
