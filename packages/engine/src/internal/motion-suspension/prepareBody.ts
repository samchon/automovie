import type {
  IAutoMovieMotionSuspension,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/**
 * The body's offset from its pitch and roll in degrees and heave in metres:
 * the heave, and the pitch about `+X` then the roll about `+Z`.
 */
export function prepareBody(): (
  pitch: number,
  roll: number,
  heave: number,
) => IAutoMovieMotionSuspension.ISample {
  const rolled: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const pitched: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return (
    pitch: number,
    roll: number,
    heave: number,
  ): IAutoMovieMotionSuspension.ISample => ({
    pitch,
    roll,
    heave,
    offset: {
      translation: { x: 0, y: heave, z: 0 },
      rotation: AutoMovieEngineQuaternion.multiply(rolled(roll), pitched(pitch)),
      scale: { x: 1, y: 1, z: 1 },
    },
  });
}
