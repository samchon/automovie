import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";

import type { IAdjustment } from "./IAdjustment";
import type { IFoot } from "./IFoot";

/**
 * The unconstrained goal's correction at the change of solver.
 */
export function difference(held: IFoot, free: IFoot): IAdjustment {
  return {
    ankle: AutoMovieCoreVector3.subtract(held.ankle, free.ankle),
    knee: AutoMovieCoreVector3.subtract(held.knee, free.knee),
    turn: AutoMovieCoreQuaternion.prepareSlerp(
      { x: 0, y: 0, z: 0, w: 1 },
      AutoMovieCoreQuaternion.multiply(
        held.rotation,
        AutoMovieCoreQuaternion.inverse(free.rotation),
      ),
    ),
    toes: held.toes - free.toes,
  };
}
