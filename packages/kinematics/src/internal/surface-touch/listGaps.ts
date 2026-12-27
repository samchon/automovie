import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { listSolids } from "../motion-measuring/listSolids";

/**
 * Prepare the solids that sites of an admitted rig name for surface-gap distance queries.
 * Solid defects are validated and reported during `AutoMovieKinematicsRigAdmission.admit`
 * (`checkRigLinks.ts`).
 *
 * @reference [C. Ericson, Real-Time Collision Detection (Morgan Kaufmann, 2005), Ch. 6]: bounding-volume hierarchy and convex separation core preparation.
 */
export function listGaps(
  rig: IAutoMovieResolvedRig,
): AutoMovieKinematicsSurfacePreparing.IGaps {
  const named: ReadonlySet<string> = new Set(
    (rig.rig.sites ?? []).flatMap(({ surface }) =>
      (surface.type === "solid" ? [surface.solid] : [])),
  );
  return new Map(
    listSolids(rig).filter(({ solid }) => named.has(solid.id)).map(
      ({ solid }) => [
        solid.id,
        AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(solid).value,
      ],
    ),
  );
}
