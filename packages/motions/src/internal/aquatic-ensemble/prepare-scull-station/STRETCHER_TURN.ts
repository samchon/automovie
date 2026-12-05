import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Rotation from the toe-facing plate axes to the foot axes. */
export const STRETCHER_TURN: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
