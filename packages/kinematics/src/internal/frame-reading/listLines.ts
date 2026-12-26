import { AutoMovieGeometrySurfaceLineOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { listSolids } from "../motion-measuring/listSolids";

/**
 * Prepare every solid of an admitted rig that has a surface for ray-surface line intersection
 * queries. Solid defects are validated and reported during `AutoMovieKinematicsRigAdmission.admit`
 * (`checkRigLinks.ts`).
 *
 * @reference [C. Ericson, Real-Time Collision Detection (Morgan Kaufmann, 2005), Ch. 6]: bounding-volume hierarchy preparation for ray-surface queries.
 */
export function listLines(
  rig: IAutoMovieResolvedRig,
): readonly AutoMovieKinematicsSurfacePreparing.ILine[] {
  return listSolids(rig).flatMap((
    { solid, link },
  ): readonly AutoMovieKinematicsSurfacePreparing.ILine[] => {
    const { value: body } = AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine(solid);
    return body === null ? [] : [{ link, body, inWorld: solid.kind === "terrain" }];
  });
}
