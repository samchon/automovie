import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { SURFACE_LEVEL } from "../motion-measuring/SURFACE_LEVEL";
import { lowestPoints } from "../motion-measuring/lowestPoints";
import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import { meetRound } from "../surface-touch/meetRound";
import type { IRoundDrift } from "./IRoundDrift";
import { levelSpeed } from "./levelSpeed";
import { materialSpeed } from "./materialSpeed";
import { tellOpening } from "./tellOpening";

/**
 * Read where a round surface touches a plane and how fast that place travels over both.
 *
 * The lowest points turn with their body, and the radius below them stays along the normal. On the rim of a leaning
 * disc the lowest place moves by the turn of the axis as well.
 *
 * @param from The frame of the round surface with its velocity, seen from the frame whose `+Y` is square to the plane.
 * @param still Metres a second up to which one of several lowest places may rise and still counts as lowest.
 */
export function driftOnPlane(
  over: ISurfacePoints,
  from: IPlaceState,
  still: number,
): IRoundDrift {
  const { add, addScaled, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const { rotation } = from.at;
  const { arm, up }: IRoundTouch = meetRound(null, over, from.at);
  const place: IAutoMovieVector3 = add(from.at.position, arm);
  const passes: IAutoMovieVector3 = materialSpeed(from, place);
  const at = { place, up, passes };
  const omega: IAutoMovieVector3 = scale(from.velocity.angular, AutoMovieGeometryMath.radians(1));
  const rises: readonly number[] = lowestPoints(over, rotateVector(inverse(rotation), up)).map(
    (point: IAutoMovieVector3): number => dot(up, cross(omega, rotateVector(rotation, point))),
  );
  let opening: number = (Math.max(...rises) - Math.min(...rises)) / 2;
  let runs: IAutoMovieVector3 = add(from.velocity.linear, cross(omega, addScaled(arm, up, over.radius)));
  if (over.disc) {
    const { radius } = over.disc;
    const axis: IAutoMovieVector3 = rotateVector(rotation, over.disc.axis);
    const across: IAutoMovieVector3 = addScaled(up, axis, -dot(up, axis));
    const lean: number = length(across);
    const turned: IAutoMovieVector3 = cross(omega, axis);
    if (lean <= SURFACE_LEVEL) opening += radius * length(turned);
    else {
      const unit: IAutoMovieVector3 = scale(across, 1 / lean);
      const swung: IAutoMovieVector3 = scale(
        add(scale(axis, dot(up, turned)), scale(turned, dot(up, axis))),
        -1,
      );
      const rim: IAutoMovieVector3 = scale(unit, -radius);
      runs = addScaled(
        subtract(runs, cross(omega, rim)),
        addScaled(swung, unit, -dot(unit, swung)),
        -radius / lean,
      );
    }
  }
  if (opening > still) return { ...at, along: null, reason: tellOpening(opening) };
  return {
    ...at,
    along: [levelSpeed(runs, up), levelSpeed(subtract(runs, passes), up)],
    error: 0,
  };
}
