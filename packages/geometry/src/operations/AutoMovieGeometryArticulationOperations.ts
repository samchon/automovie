import { prepareHullMargin as internalPrepareHullMargin } from "../internal/center-of-mass/prepareHullMargin";
import { preparePosedSegmentBone as internalPreparePosedSegmentBone } from "../internal/center-of-mass/preparePosedSegmentBone";
import { prepareResolveCenterOfMassMargin as internalPrepareResolveCenterOfMassMargin } from "../internal/center-of-mass/prepareResolveCenterOfMassMargin";
import { prepareResolveCenterOfMassMean as internalPrepareResolveCenterOfMassMean } from "../internal/center-of-mass/prepareResolveCenterOfMassMean";
import { prepareResolveCenterOfMassPlace as internalPrepareResolveCenterOfMassPlace } from "../internal/center-of-mass/prepareResolveCenterOfMassPlace";
import { prepareResolveCenterOfMassPoint as internalPrepareResolveCenterOfMassPoint } from "../internal/center-of-mass/prepareResolveCenterOfMassPoint";
import { segmentIndices as internalSegmentIndices } from "../internal/center-of-mass/segmentIndices";
import { prepareMeasurePhysicalJointLimits as internalPrepareMeasurePhysicalJointLimits } from "../internal/physical-joint-targets/prepareMeasurePhysicalJointLimits";
import { prepareSolvePhysicalArticulationTargets as internalPrepareSolvePhysicalArticulationTargets } from "../internal/physical-joint-targets/prepareSolvePhysicalArticulationTargets";
import { isPhysicalProfilePairExcluded as internalIsPhysicalProfilePairExcluded } from "../internal/physical-profile/isPhysicalProfilePairExcluded";

/** Prepare rigid joint fits, mass centres and signed XZ support margins. */
export namespace AutoMovieGeometryArticulationOperations {
  export const prepareHullMargin = internalPrepareHullMargin;
  export const preparePosedSegmentBone = internalPreparePosedSegmentBone;
  export const prepareResolveAutoMovieCenterOfMassMargin = internalPrepareResolveCenterOfMassMargin;
  export const prepareResolveCenterOfMassMean = internalPrepareResolveCenterOfMassMean;
  export const prepareResolveCenterOfMassPoint = internalPrepareResolveCenterOfMassPoint;
  export const prepareResolveCenterOfMassPlace = internalPrepareResolveCenterOfMassPlace;
  export const segmentIndices = internalSegmentIndices;
  export const isPhysicalProfilePairExcluded = internalIsPhysicalProfilePairExcluded;
  export const prepareMeasurePhysicalJointLimits = internalPrepareMeasurePhysicalJointLimits;
  /**
   * Fit world targets to a fixed joint forest without stepping a simulation.
   * Inspect the remaining metre residual even when a fit succeeds.
   */
  export const prepareSolvePhysicalArticulationTargets = internalPrepareSolvePhysicalArticulationTargets;
}
