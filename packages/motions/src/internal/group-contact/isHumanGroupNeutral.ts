import {
  AutoMovieCorePhysicalRotationVector,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { HumanGroupWorldAxis } from "./HumanGroupWorldAxis";

/** The displayed quaternion is neutral with either sign. */
export function isHumanGroupNeutral(
  origin: IAutoMovieQuaternion,
  axis: HumanGroupWorldAxis,
  value: number,
): boolean {
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    origin,
    AutoMovieCorePhysicalRotationVector.exp({
      x: axis === 0 ? value : 0,
      y: axis === 1 ? value : 0,
      z: axis === 2 ? value : 0,
    }),
  );
  return rotation.x === 0 && rotation.y === 0 && rotation.z === 0;
}
