/**
 * Shared segment geometry operations.
 *
 * @module
 */
export type { IClosestSegmentParameters } from "../internal/segment-geometry/IClosestSegmentParameters";
export type { IPreparedClosestSegment } from "../internal/segment-geometry/IPreparedClosestSegment";
export { closestPackedSegments } from "../internal/segment-geometry/closestPackedSegments";
export { closestPreparedSegmentPoints } from "../internal/segment-geometry/closestPreparedSegmentPoints";
export { preparePointSegmentLength } from "../internal/segment-geometry/pointSegmentParameter/preparePointSegmentLength";
export { prepareClosestSegment } from "../internal/segment-geometry/prepareClosestSegment";
export { segmentShare } from "../internal/segment-geometry/segmentShare";
export { solveClosestSegmentParameters } from "../internal/segment-geometry/solveClosestSegmentParameters";
