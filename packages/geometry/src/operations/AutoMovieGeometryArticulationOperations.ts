import { prepareHullMargin as internalPrepareHullMargin } from "../internal/center-of-mass/prepareHullMargin";
import { preparePosedSegmentBone as internalPreparePosedSegmentBone } from "../internal/center-of-mass/preparePosedSegmentBone";
import { prepareResolveCenterOfMassMargin as internalPrepareResolveCenterOfMassMargin } from "../internal/center-of-mass/prepareResolveCenterOfMassMargin";
import { prepareResolveCenterOfMassMean as internalPrepareResolveCenterOfMassMean } from "../internal/center-of-mass/prepareResolveCenterOfMassMean";
import { prepareResolveCenterOfMassPoint as internalPrepareResolveCenterOfMassPoint } from "../internal/center-of-mass/prepareResolveCenterOfMassPoint";
import { prepareResolveCenterOfMassPlace as internalPrepareResolveCenterOfMassPlace } from "../internal/center-of-mass/prepareResolveCenterOfMassPlace";
import { segmentIndices as internalSegmentIndices } from "../internal/center-of-mass/segmentIndices";

/** Prepare rigid segment positions, mass centres and signed XZ support margins. */
export namespace AutoMovieGeometryArticulationOperations {
  export const prepareHullMargin = internalPrepareHullMargin;
  export const preparePosedSegmentBone = internalPreparePosedSegmentBone;
  export const prepareResolveAutoMovieCenterOfMassMargin = internalPrepareResolveCenterOfMassMargin;
  export const prepareResolveCenterOfMassMean = internalPrepareResolveCenterOfMassMean;
  export const prepareResolveCenterOfMassPoint = internalPrepareResolveCenterOfMassPoint;
  export const prepareResolveCenterOfMassPlace = internalPrepareResolveCenterOfMassPlace;
  export const segmentIndices = internalSegmentIndices;
}
