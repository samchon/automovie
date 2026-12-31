import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import type { ITouchPair } from "../surface-touch/ITouchPair";
import { placeTouchPair } from "../surface-touch/placeTouchPair";
import type { IRoundDrift } from "./IRoundDrift";
import { materialSpeed } from "./materialSpeed";
import { tellOpening } from "./tellOpening";

/** What each reason of Geometry means for a place of touch. */
const REASONS: Readonly<Record<AutoMovieGeometrySurfaceGapOperations.ISurfaceGapDriftUndecided["reason"], string>> = {
  ridge: "A smooth piece of a surface ends at the place of touch, so its speed differs from one side to the other.",
  several: "The surfaces touch in several directions at once.",
  normal: "The direction of the touch is not known closely enough for a speed.",
};

/**
 * Read where two surfaces touch and how fast that place travels over each of them, from the curvature of both.
 *
 * @param from The frame of the upper surface with its velocity, seen from the frame of the lower one.
 * @param still Metres a second up to which a shared length may open at an end and still counts as shared.
 */
export function driftRound(
  pair: ITouchPair,
  from: IPlaceState,
  still: number,
): IRoundDrift {
  const { cross, dot, length, scale } = AutoMovieGeometryVector3;
  const gap: AutoMovieGeometrySurfaceGapOperations.ISurfaceGap = AutoMovieGeometrySurfaceGapOperations.createSurfaceGap();
  const [low, high]: ReturnType<typeof placeTouchPair> = placeTouchPair(pair, from.at);
  const drift: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapDrift =
    AutoMovieGeometrySurfaceGapOperations.readSurfaceGapDrift(
      pair.under.body,
      low,
      pair.over.body,
      high,
      pair.work,
      gap,
    );
  const { normal: up, pointB: place } = gap;
  const passes: IAutoMovieVector3 = materialSpeed(from, place);
  const at = { place, up, passes };
  if (drift.type === "undecided")
    return { ...at, along: null, reason: REASONS[drift.reason] };

  const omega: IAutoMovieVector3 = scale(from.velocity.angular, AutoMovieGeometryMath.radians(1));
  const tilt: IAutoMovieVector3 = cross(omega, up);
  // Two edges alongside each other cross as soon as one turns about the normal.
  const twist: number = drift.crossed ? Math.abs(dot(omega, up)) : 0;
  const opening: number = drift.extents.reduce(
    (most: number, extent: IAutoMovieVector3): number =>
      Math.max(most, Math.abs(dot(tilt, extent)), twist * length(extent)),
    0,
  );
  if (opening > still) return { ...at, along: null, reason: tellOpening(opening) };
  // Both rows of a surface stand square to each other.
  const over = ([x, y]: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapDriftKnown["overA"]): number =>
    AutoMovieGeometryMath.hypot(
      dot(x.linear, passes) + dot(x.angular, omega),
      dot(y.linear, passes) + dot(y.angular, omega),
    );
  return {
    ...at,
    along: [over(drift.overA), over(drift.overB)],
    error: drift.error.linear * length(passes) + drift.error.angular * length(omega),
  };
}
