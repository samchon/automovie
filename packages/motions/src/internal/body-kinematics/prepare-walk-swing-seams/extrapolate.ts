import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";

import type { IFoot } from "./IFoot";

/**
 * One tick along the owning phase's existing backward endpoint estimate.
 */
export function extrapolate(last: IFoot, previous: IFoot): IFoot {
  return {
    ankle: AutoMovieCoreVector3.add(
      last.ankle,
      AutoMovieCoreVector3.subtract(last.ankle, previous.ankle),
    ),
    knee: AutoMovieCoreVector3.add(
      last.knee,
      AutoMovieCoreVector3.subtract(last.knee, previous.knee),
    ),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(
          last.rotation,
          AutoMovieCoreQuaternion.inverse(previous.rotation),
        ),
        last.rotation,
      ),
    ),
    toes: 2 * last.toes - previous.toes,
  };
}
