import type {
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";
import { addScaled, cross, dot, length, normalize } from "../vectors/vector3";

/**
 * Count a range from the rest of a bone that is stated from another direction.
 *
 * The rest lies at `atan2(a . (r x u), r . u)` from the direction, with the axis
 * `a` and the two directions `r` and `u` square to it, in the turn nearest to the
 * middle of the range. A rest outside the range contradicts it, so it is refused.
 *
 * @param limit The range, degrees.
 * @param lateral The axis of the turn, of any length.
 * @param bone The bone's direction at rest.
 * @param from The direction from which the range counts, in the same axes.
 * @returns The range from rest, within a half turn either way.
 */
export function rangeFromRest(
  limit: IAutoMovieRigRange,
  lateral: Readonly<IAutoMovieVector3>,
  bone: Readonly<IAutoMovieVector3>,
  from: Readonly<IAutoMovieVector3>,
): IAutoMovieRigRange {
  if (!(limit.least <= limit.most))
    throw new RangeError(`The range from ${limit.least} to ${limit.most} is none`);
  const about: IAutoMovieVector3 = normalize(lateral);
  const [r, u]: IAutoMovieVector3[] = [square(from), square(bone)];
  const turned: number =
    atan2Binary64(dot(about, cross(r!, u!)), dot(r!, u!)) * (180 / Math.PI);
  const rest: number = nearestCycle(
    turned,
    (limit.least + limit.most) / 2,
    360,
  );
  if (limit.least - rest > ROUNDING || rest - limit.most > ROUNDING)
    throw new RangeError(
      // Six decimals, so that the message shows no rounding of the frames.
      `Rests at ${Number(rest.toFixed(6)) + 0} degrees, outside its ${limit.least} to ${limit.most}`,
    );
  return {
    least: Math.max(-180, Math.min(0, limit.least - rest)),
    most: Math.min(180, Math.max(0, limit.most - rest)),
  };

  /** A direction without its part along the axis. */
  function square(direction: Readonly<IAutoMovieVector3>): IAutoMovieVector3 {
    const unit: IAutoMovieVector3 = normalize(direction);
    const across: IAutoMovieVector3 = addScaled(unit, about, -dot(unit, about));
    if (!(length(across) > weldDistance(1)))
      throw new RangeError("The angle about an axis needs directions beside it");
    return across;
  }
}

/**
 * Degrees within which a rest counts as standing on the end of its range: the
 * rounding of a full turn read back from composed unit quaternions.
 */
const ROUNDING: number = 360 / 0x1_0000_0000_0000;
