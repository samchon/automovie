import { AutoMovieGeometrySegmentGeometryOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const segmentShare = AutoMovieGeometrySegmentGeometryOperations.segmentShare;
const addScaled = AutoMovieGeometryVector3.addScaled;
const dot = AutoMovieGeometryVector3.dot;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * A reader of the point of a segment nearest a point.
 */
export function prepareNearest(
  from: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const span: number = dot(axis, axis);
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    addScaled(
      from,
      axis,
      segmentShare(dot(subtract(point, from), axis), span),
    );
}
