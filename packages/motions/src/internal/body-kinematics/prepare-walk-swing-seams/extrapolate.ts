import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import type { IFoot } from "./IFoot";

/**
 * One tick along the owning phase's existing backward endpoint estimate.
 */
export function extrapolate(last: IFoot, previous: IFoot): IFoot {
  return {
    ankle: AutoMovieEngineVector3.add(
      last.ankle,
      AutoMovieEngineVector3.subtract(last.ankle, previous.ankle),
    ),
    knee: AutoMovieEngineVector3.add(
      last.knee,
      AutoMovieEngineVector3.subtract(last.knee, previous.knee),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          last.rotation,
          AutoMovieEngineQuaternion.inverse(previous.rotation),
        ),
        last.rotation,
      ),
    ),
    toes: 2 * last.toes - previous.toes,
  };
}
