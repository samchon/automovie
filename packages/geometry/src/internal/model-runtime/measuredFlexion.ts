import type {
  IAutoMovieAngleRange, IAutoMovieModelJointLimit, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { axis } from "../rigid-transforms/transform/axis";
import { cross, dot, length, normalize } from "../vectors/vector3";

/** Convert a side-view measurement to signed offsets about the model's lateral axis. */
export function measuredFlexion(
  spec: IAutoMovieModelJointLimit, lateral: IAutoMovieVector3, frame: IAutoMovieTransform,
  parent?: IAutoMovieTransform,
): IAutoMovieAngleRange {
  if (lateral.y !== 0 || !length(lateral)) throw new RangeError("A measured range needs a level lateral axis");
  const front = cross(normalize(lateral), { x: 0, y: 1, z: 0 });
  const current: number = angle(frame);
  const relative: boolean = spec.type === "included" || spec.parent !== undefined;
  if (relative && !parent) throw new RangeError("Missing upper bone for a measured bend");
  // A positive right-handed rotation about lateral turns a downward bone away from front.
  const bend = principal((relative ? angle(parent!) : 0) - current);
  let min: number;
  let max: number;
  if (spec.type === "included") {
    const { flexion, extension, side } = spec;
    if (!(flexion >= 0 && flexion <= (extension ?? 360) && (extension ?? 360) <= 360))
      throw new RangeError("Invalid measured included angle");
    min = side === "cranial" ? flexion - 180 - bend : extension === undefined ? -180 : 180 - extension - bend;
    max = side === "caudal" ? 180 - flexion - bend : extension === undefined ? 180 : extension - 180 - bend;
  } else {
    if (spec.range.min > spec.range.max) throw new RangeError("Reversed source rig range");
    const source = (spec.parent === undefined ? 0 : direction(spec.parent)) - direction(spec.bone);
    const delta = principal(bend - source);
    min = spec.range.min - delta;
    max = spec.range.max - delta;
  }
  return { min: min > 0 ? -180 : Math.max(-180, min), max: max < 0 ? 180 : Math.min(180, max) };

  function angle(value: IAutoMovieTransform): number {
    const unit = axis(value, "y");
    return direction({ ahead: dot(unit, front), down: -unit.y });
  }
  function direction(value: IAutoMovieModelJointLimit.IDirection): number {
    if (typeof value === "number") return value;
    if (!value.ahead && !value.down) throw new RangeError("Missing side-view direction");
    return Math.atan2(value.ahead, value.down) * (180 / Math.PI);
  }
  function principal(value: number): number {
    const result = value % 360;
    return result > 180 ? result - 360 : result < -180 ? result + 360 : result;
  }
}
