import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { listSolids } from "../motion-measuring/listSolids";

/** Prepare the solids that sites of a rig name. What is wrong with a solid is told where its rig is read. */
export function listGaps(
  rig: IAutoMovieResolvedRig,
): AutoMovieKinematicsSurfacePreparing.IGaps {
  const named: ReadonlySet<string> = new Set(
    (rig.rig.sites ?? []).flatMap(({ surface }) =>
      (surface.type === "solid" ? [surface.solid] : [])),
  );
  return new Map(
    listSolids(rig).filter(({ solid }) => named.has(solid.id)).map(({ solid }) => [
      solid.id,
      AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(solid).value,
    ]),
  );
}
