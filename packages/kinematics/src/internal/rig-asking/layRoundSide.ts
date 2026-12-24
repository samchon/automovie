import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySegmentGeometryOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICoverSide } from "./ICoverSide";

/**
 * Make a side of a round body around a line.
 *
 * It is the surface of a cylinder around each straight part of the line and of a ball at
 * each bend. All that is no farther from the line than the radius is no way from these
 * bodies, and it lies on their surface where nothing of it is nearer.
 *
 * @param line Its points in order, each at another place than the one before. A single
 *   point has to be capped and makes a ball.
 * @param closed Whether the last point joins the first.
 * @param capped Whether a ball ends the line on both ends. Otherwise what goes beyond an
 *   end is off the side.
 * @param reach The distance from the line at which a surface touches it.
 */
export function layRoundSide(
  line: readonly IAutoMovieVector3[],
  closed: boolean,
  capped: boolean,
  reach: number,
): ICoverSide {
  const { cross, distance, dot, length, normalize, subtract } = AutoMovieGeometryVector3;
  const axes: readonly Axis[] = line.slice(closed ? 0 : 1).map(
    (point, index): Axis => [
      line[closed ? (index + line.length - 1) % line.length : index]!,
      point,
    ],
  );
  const balls: readonly IAutoMovieVector3[] = closed || capped
    ? line
    : line.slice(1, -1);
  const middle: readonly Axis[] = axes.length === 0
    ? [[line[0]!, line[0]!]]
    : axes;
  return {
    parts: [
      ...axes.map(distanceFromBar),
      ...balls.map((centre) => (point: IAutoMovieVector3): number => Math.max(distance(point, centre) - reach, 0)),
    ],
    sunk: (corners) => reach - middle.reduce((least, axis) => Math.min(least, distanceBetween(corners, axis)), Infinity),
    above: null,
  };

  function distanceFromBar(
    [from, to]: Axis,
  ): (
    point: IAutoMovieVector3,
  ) => number {
    const direction: IAutoMovieVector3 = normalize(subtract(to, from));
    const end: number = distance(from, to);
    return (point) => {
      const way: IAutoMovieVector3 = subtract(point, from);
      const along: number = dot(way, direction);
      return AutoMovieGeometryMath.hypot(
        Math.max(length(cross(way, direction)) - reach, 0),
        Math.max(-along, along - end, 0),
      );
    };
  }

  function distanceBetween(
    corners: readonly IAutoMovieVector3[],
    [from, to]: Axis,
  ): number {
    if (corners.length === 2)
      return AutoMovieGeometryMath.segmentSegmentDistance(corners[0]!, corners[1]!, from, to);
    return AutoMovieGeometryMeshInspectionOperations.prepareSegmentTriangleDistance([...corners])(
      AutoMovieGeometrySegmentGeometryOperations.prepareClosestSegment(from, to),
      to,
    );
  }
}

type Axis = readonly [IAutoMovieVector3, IAutoMovieVector3];
