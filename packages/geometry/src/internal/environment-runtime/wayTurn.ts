import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import type { IWayTurn } from "./IWayTurn";

/**
 * Turn a way at one place: on a bend where a radius is stated, and otherwise in a
 * corner whose borders are drawn out to where they meet.
 *
 * @reference [Clipper2](https://github.com/AngusJohnson/Clipper2): the miter of an
 * offset
 * @param before Unit direction toward the place on the plan, or `undefined` at the first one.
 * @param after Unit direction away from it, or `undefined` at the last one.
 * @param half Half of the greatest width beside the place, metres.
 * @param stop Radius of the middle of the way, and the whole length that is level.
 * @param tell Hears why the turn is not as stated.
 */
export function wayTurn(
  before: IAutoMovieEnvironmentPlanPoint | undefined,
  after: IAutoMovieEnvironmentPlanPoint | undefined,
  half: number,
  { radius, landing = 0, width }: { readonly width?: number; readonly radius?: number | undefined; readonly landing?: number | undefined },
  tell: (field: "radius" | null, reason: string) => void,
): IWayTurn {
  const corner: IWayTurn = {
    skew: 0,
    tangent: 0,
    radius: 0,
    angle: 0,
    side: 0,
    level: landing / 2,
  };
  if (!before || !after) return corner;
  const opening: number = 1 + before.x * after.x + before.z * after.z;
  const across: number = before.z * after.x - before.x * after.z;
  if (opening <= 0) {
    tell(
      null,
      "The way turns back on itself. State a second place beside this one.",
    );
    return corner;
  }
  if (radius !== undefined && across !== 0) {
    if (radius > half)
      return { ...corner, tangent: radius * Math.abs(across) / opening, radius,
        angle: atan2Binary64(Math.abs(across), opening), side: Math.sign(across) };
    tell(
      "radius",
      `A bend of ${radius} m lies inside the half width of ${half} m, so the way has a corner here`,
    );
  }
  // Clipper2 4be46556 CPP/Clipper2Lib/src/clipper.offset.cpp:258-270: borders drawn out to their meeting.
  // Clearance on a bend depends on both neighbours. The two mitres share only the station width.
  const skew: number = (width === undefined ? half : width / 2) * across / opening;
  return { ...corner, skew, level: Math.max(Math.abs(skew), landing / 2) };
}
