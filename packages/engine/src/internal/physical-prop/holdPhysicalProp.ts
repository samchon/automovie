import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../vectors/vector3/ZERO";

/** Sample a prop held still at a pose: copies of the pose and zero rates. */
export function holdPhysicalProp(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  return {
    transform: { position: { ...position }, rotation: { ...rotation } },
    velocity: { ...ZERO },
    acceleration: { ...ZERO },
    angularVelocity: { ...ZERO },
  };
}
