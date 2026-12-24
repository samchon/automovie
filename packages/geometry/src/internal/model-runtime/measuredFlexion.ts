import type {
  IAutoMovieAngleRange,
  IAutoMovieModelJointLimit,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axis } from "../rigid-transforms/transform/axis";
import { cross, dot, length, normalize } from "../vectors/vector3";

/**
 * Degrees within which a rest counts as standing on the end of its range: the
 * rounding of a full turn read back from composed unit quaternions.
 */
const ROUNDING: number = 360 / 0x1_0000_0000_0000;

/**
 * Convert a side-view measurement to signed offsets about the model's lateral
 * axis. A rest outside the measurement contradicts it, so it is refused.
 */
export function measuredFlexion(
  spec: IAutoMovieModelJointLimit, lateral: IAutoMovieVector3, frame: IAutoMovieTransform,
  parent?: IAutoMovieTransform,
): IAutoMovieAngleRange {
  if (lateral.y !== 0 || !length(lateral))
    throw new RangeError("A measured range needs a level lateral axis");
  const front = cross(normalize(lateral), { x: 0, y: 1, z: 0 });
  const current: number = angle(frame);
  const relative: boolean = spec.type === "included" ||
    spec.parent !== undefined;
  if (relative && !parent)
    throw new RangeError("Missing upper bone for a measured bend");
  // A positive right-handed rotation about lateral turns a downward bone away from front.
  const bend = principal((relative ? angle(parent!) : 0) - current);
  let min: number;
  let max: number;
  if (spec.type === "included") {
    const { flexion, extension, side } = spec;
    if (!(flexion >= 0 && flexion <= extension && extension <= 360))
      throw new RangeError("Invalid measured included angle");
    min = (side === "cranial" ? flexion - 180 : 180 - extension) - bend;
    max = (side === "cranial" ? extension - 180 : 180 - flexion) - bend;
    if (min > ROUNDING || max < -ROUNDING)
      throw new RangeError(
        `Rests at ${shown(side === "cranial" ? 180 + bend : 180 - bend)} degrees, outside its measured ${flexion} to ${extension}`,
      );
  } else {
    if (spec.range.min > spec.range.max)
      throw new RangeError("Reversed source rig range");
    const source = (spec.parent === undefined ? 0 : direction(spec.parent)) -
      direction(spec.bone);
    const delta = principal(bend - source);
    min = spec.range.min - delta;
    max = spec.range.max - delta;
    if (min > ROUNDING || max < -ROUNDING)
      throw new RangeError(
        `Rests at ${shown(delta)} degrees from the source rig's rest, outside its ${spec.range.min} to ${spec.range.max}`,
      );
  }
  return {
    min: Math.max(-180, Math.min(0, min)),
    max: Math.min(180, Math.max(0, max)),
  };

  /** Six decimals, so that a message shows no rounding of the frames. */
  function shown(value: number): number {
    return Number(value.toFixed(6)) + 0;
  }
  function angle(value: IAutoMovieTransform): number {
    const unit = axis(value, "y");
    return direction({ ahead: dot(unit, front), down: -unit.y });
  }
  function direction(value: IAutoMovieModelJointLimit.IDirection): number {
    if (typeof value === "number") return value;
    if (!value.ahead && !value.down)
      throw new RangeError("Missing side-view direction");
    return Math.atan2(value.ahead, value.down) * (180 / Math.PI);
  }
  function principal(value: number): number {
    const result = value % 360;
    return result > 180 ? result - 360 : result < -180 ? result + 360 : result;
  }
}
