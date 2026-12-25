import { AutoMovieGeometrySurfaceLineOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { listSolids } from "../motion-measuring/listSolids";

/** Prepare every solid of a rig that has a surface. What is wrong with a solid is told where its rig is read. */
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
