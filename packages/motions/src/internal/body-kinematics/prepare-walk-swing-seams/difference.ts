import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import type { IAdjustment } from "./IAdjustment";
import type { IFoot } from "./IFoot";

/**
 * The unconstrained goal's correction at the change of solver.
 */
export function difference(held: IFoot, free: IFoot): IAdjustment {
  return {
    ankle: AutoMovieEngineVector3.subtract(held.ankle, free.ankle),
    knee: AutoMovieEngineVector3.subtract(held.knee, free.knee),
    turn: AutoMovieEngineQuaternion.prepareSlerp(
      { x: 0, y: 0, z: 0, w: 1 },
      AutoMovieEngineQuaternion.multiply(
        held.rotation,
        AutoMovieEngineQuaternion.inverse(free.rotation),
      ),
    ),
    toes: held.toes - free.toes,
  };
}
