import type { IAutoMovieVector3 } from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { cross, dot } from "../vectors/vector3";
import type { IRestCorner } from "./IRestCorner";
import type { IRestTip } from "./IRestTip";

/**
 * Turn in radians after which a falling thing touches the ground with a further corner, or after which its
 * centre of mass is as low as this support lets it come, whichever is first.
 *
 * Rodrigues' formula gives the height of a corner over the pivot as `axial + a cos t + b sin t`. The corner
 * reaches the ground where this first falls to the difference of the two radii.
 */
export function turnUntilTouch(
  corners: readonly IRestCorner[],
  { pivot, axis }: IRestTip,
  tolerance: number,
): number {
  const period: number = Math.PI * 2;
  const own = coefficients(pivot);
  let turn: number = atan2Binary64(own.b, own.a);
  if (turn < 0) turn += period;
  for (const corner of corners) {
    const { axial, a, b } = coefficients({
      x: corner.x - pivot.x,
      y: corner.y - pivot.y,
      z: corner.z - pivot.z,
    });
    const reach: number = hypotBinary64(a, b);
    const depth: number = corner.radius - pivot.radius - axial;
    // One that never comes under the ground, such as another corner on the axis.
    if (reach + depth <= tolerance || Math.abs(depth) >= reach) continue;
    const lowest: number = atan2Binary64(-b, -a);
    const enters: number = lowest - acosBinary64(-depth / reach);
    // A corner on the ground that now lifts enters again only near the end of a whole turn.
    turn = Math.min(turn, enters < 0 ? enters + period : enters);
  }
  return turn;

  function coefficients(
    point: IAutoMovieVector3,
  ): { axial: number; a: number; b: number } {
    const axial: number = axis.y * dot(axis, point);
    return { axial, a: point.y - axial, b: cross(axis, point).y };
  }
}
