import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieVector3,
} from "@automovie/interface";

import { groupWay } from "./groupWay";
import { spreadOf } from "./spreadOf";

/**
 * Metres that a camera placed by `fitGroup` travels at most over a span in which
 * its rotation turns too.
 *
 * Read in axes that turn with the camera about the first framed point, each point
 * also travels by the turn times its distance from that point. The camera adds
 * the turn times its own distance from it. That distance grows by the way that is
 * sought, which gives one linear equation.
 *
 * @param points Framed points in the world at one second of the span.
 * @param position The camera fitted to them.
 * @param way Metres that no framed point exceeds.
 * @param turn Radians that the rotation turns at most.
 * @returns Infinity when the turn is too great for a bound.
 */
export function aimedGroupWay(
  points: readonly IAutoMovieVector3[],
  position: IAutoMovieVector3,
  projection: Pick<IAutoMovieFilmView.IProjection, "left" | "right" | "bottom" | "top" | "near">,
  way: number,
  turn: number,
): number {
  if (turn >= 1) return Infinity;
  const fitted: number = groupWay(
    projection,
    way + turn * (spreadOf(points) + 2 * way),
  );
  return (fitted +
    way +
    turn * (AutoMovieGeometryVector3.distance(position, points[0]!) +
    way)) /
    (1 -
    turn);
}
