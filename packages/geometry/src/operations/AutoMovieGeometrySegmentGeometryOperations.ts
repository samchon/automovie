import type { IClosestSegmentParameters as internalIClosestSegmentParameters } from "../internal/segment-geometry/IClosestSegmentParameters";
import type { IPreparedClosestSegment as internalIPreparedClosestSegment } from "../internal/segment-geometry/IPreparedClosestSegment";
import { closestPackedSegments as internalClosestPackedSegments } from "../internal/segment-geometry/closestPackedSegments";
import { closestPreparedSegmentPoints as internalClosestPreparedSegmentPoints } from "../internal/segment-geometry/closestPreparedSegmentPoints";
import { preparePointSegmentLength as internalPreparePointSegmentLength } from "../internal/segment-geometry/pointSegmentParameter/preparePointSegmentLength";
import { prepareClosestSegment as internalPrepareClosestSegment } from "../internal/segment-geometry/prepareClosestSegment";
import { segmentShare as internalSegmentShare } from "../internal/segment-geometry/segmentShare";
import { solveClosestSegmentParameters as internalSolveClosestSegmentParameters } from "../internal/segment-geometry/solveClosestSegmentParameters";

/** Shared segment geometry operations. */
export namespace AutoMovieGeometrySegmentGeometryOperations {
  export const closestPackedSegments = internalClosestPackedSegments;
  export const closestPreparedSegmentPoints = internalClosestPreparedSegmentPoints;
  export type IClosestSegmentParameters = internalIClosestSegmentParameters;
  export type IPreparedClosestSegment = internalIPreparedClosestSegment;
  export const prepareClosestSegment = internalPrepareClosestSegment;
  export const preparePointSegmentLength = internalPreparePointSegmentLength;
  export const segmentShare = internalSegmentShare;
  export const solveClosestSegmentParameters = internalSolveClosestSegmentParameters;
}
