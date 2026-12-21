import type { IAutoMovieTwoBoneIK } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { acosDeg } from "./acosDeg";
import { validateReachDistance } from "./validateReachDistance";
import { validateSegmentLength } from "./validateSegmentLength";

const HIGH_SCALE: number = powBinary64(2, 510);
const LOW_SCALE: number = powBinary64(2, -511);

export function prepareSolveTwoBoneIK(
  upper: number,
  lower: number,
): (distance: number) => IAutoMovieTwoBoneIK {
  validateSegmentLength("upper", upper);
  validateSegmentLength("lower", lower);
  const min: number = Math.abs(upper - lower);
  const max: number = upper + lower;
  const longest: number = Math.max(upper, lower);
  return (distance: number): IAutoMovieTwoBoneIK => {
    validateReachDistance(distance);
    const clamped: boolean = distance < min || distance > max;
    const reach: number = Math.min(Math.max(distance, min), max);
    const magnitude: number = Math.max(longest, reach);
    const scaled: boolean = magnitude < LOW_SCALE || magnitude > HIGH_SCALE;
    const u: number = scaled ? upper / magnitude : upper;
    const l: number = scaled ? lower / magnitude : lower;
    const d: number = scaled ? reach / magnitude : reach;
    if (u * l === 0 || (reach !== 0 && (d === 0 || u * d === 0)))
      throw new Error("two-bone IK side ratios exceed represented precision.");
    const bend: number = acosDeg((u * u + l * l - d * d) / (2 * u * l));
    const lift: number =
      d === 0 ? 0 : acosDeg((u * u + d * d - l * l) / (2 * u * d));
    return { bend, lift, clamped, reachError: Math.abs(distance - reach) };
  };
}
