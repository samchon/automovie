import type { IAutoMoviePreparedJointRotationFrame } from "@automovie/interface";

import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic";
import { SWING_TWIST_RAYS } from "./SWING_TWIST_RAYS";

export function prepareSwingTwistRadius(
  joint: IAutoMoviePreparedJointRotationFrame,
): (azimuth: number) => number {
  const table: Float64Array = joint.region.table;
  return (azimuth: number): number => {
    const place: number =
      positiveModulo(azimuth, 360) /
      (360 / SWING_TWIST_RAYS);
    const before: number =
      Math.floor(place) % SWING_TWIST_RAYS;
    const after: number = (before + 1) % SWING_TWIST_RAYS;
    const along: number = place - Math.floor(place);
    return table[before]! + (table[after]! - table[before]!) * along;
  };
}
