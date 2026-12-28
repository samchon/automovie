import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { solidOfSite } from "./solidOfSite";

/**
 * Prepare the solids that sites of an admitted rig name for surface-gap distance queries.
 * Solid defects are validated and reported during `AutoMovieKinematicsRigAdmission.admit`.
 *
 * @reference [C. Ericson, Real-Time Collision Detection (Morgan Kaufmann, 2005), Ch. 6]: bounding-volume hierarchy and convex separation core preparation.
 */
export function listGaps(
  rig: IAutoMovieResolvedRig,
): AutoMovieKinematicsSurfacePreparing.IGaps {
  const prepared: Map<
    string,
    AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null
  > = new Map();
  const sites = rig.rig.sites ?? [];
  for (let index = 0; index < sites.length; ++index) {
    const site = sites[index]!;
    if (site.surface.type !== "solid" || prepared.has(site.surface.solid))
      continue;
    const solid: IAutoMovieRigSolid | null = solidOfSite(
      rig,
      index,
      site.surface.solid,
    );
    if (solid !== null) {
      prepared.set(
        solid.id,
        AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(solid).value,
      );
    }
  }
  return prepared;
}
