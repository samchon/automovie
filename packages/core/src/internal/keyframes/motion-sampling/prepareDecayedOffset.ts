import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readRotationVectorExponential } from "../../rotation/readRotationVectorExponential";
import { prepareDecay } from "./prepareDecay";

/**
 * Prepare the decayed rotation-vector exponential, including the original
 * near-zero branch.
 */
export function prepareDecayedOffset(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  through: boolean,
): (t: number) => IAutoMovieQuaternion | null {
  const decay: (t: number) => IAutoMovieVector3 = prepareDecay(
    x,
    v,
    duration,
    through,
  );
  return (t: number): IAutoMovieQuaternion | null => {
    const turn: IAutoMovieVector3 = decay(t);
    const angle: number = Math.hypot(turn.x, turn.y, turn.z);
    return angle < 1e-12 ? null : readRotationVectorExponential(turn, angle);
  };
}
