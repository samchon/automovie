import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, addScaled, cross, dot, subtract } from "../vectors/vector3";

/**
 * Find how far a bent chain has to turn at its first point, so that its last one stays on the
 * line between both ends at rest.
 *
 * @param points The ends of the links at rest, one more than there are links.
 * @param turns Degrees of the hinge before each link at the full bend.
 * @param share Share of that bend.
 * @returns Degrees about the axis.
 */
export function chordTurn(
  points: readonly IAutoMovieVector3[],
  turns: readonly number[],
  axis: IAutoMovieVector3,
  share: number,
): number {
  const turned: ReturnType<typeof prepareAxisAngle> = prepareAxisAngle(axis);
  let angle: number = 0;
  let end: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [i, turn] of turns.entries()) {
    angle += turn * share;
    end =
      add(end, rotateVector(turned(angle), subtract(points[i + 1]!, points[i]!)));
  }
  const square = (way: IAutoMovieVector3): IAutoMovieVector3 =>
    addScaled(way, axis, -dot(way, axis));
  const now: IAutoMovieVector3 = square(end);
  const rest: IAutoMovieVector3 = square(subtract(points.at(-1)!, points[0]!));
  return atan2Binary64(dot(axis, cross(now, rest)), dot(now, rest)) *
    (180 /
    Math.PI);
}
