import { AutoMovieGeometryArticulationOperations as Articulation } from "@automovie/geometry";

/** Joint limits, articulated poses and profile exclusions. */
export namespace AutoMovieCoreArticulation {
  /** Measure excursions beyond the supplied joint limits. */
  export const prepareMeasurePhysicalJointLimits = Articulation.prepareMeasurePhysicalJointLimits;

  /** Bind the articulated fit used by the standing pose. */
  export const prepareSolvePhysicalArticulationTargets = Articulation.prepareSolvePhysicalArticulationTargets;

  /** Check the profile's pair exclusions for the two given segments. */
  export const isPhysicalProfilePairExcluded = Articulation.isPhysicalProfilePairExcluded;
}
