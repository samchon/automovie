import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { ISurfaceLineBody } from "./ISurfaceLineBody";
import { prepareConvexLine } from "./prepareConvexLine";
import { prepareGroundLine } from "./prepareGroundLine";
import { prepareTriangleLine } from "./prepareTriangleLine";
import { readLineFaces } from "./readLineFaces";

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
  const faces: ReturnType<typeof readLineFaces> = readLineFaces(
    solid,
    (finding) => void errors.push(finding),
  );
  const value: ISurfaceLineBody | null = faces &&
    (faces.type === "triangles" ? prepareTriangleLine(faces.corners) : prepareConvexLine(faces.solid));
  return value !== null && errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
