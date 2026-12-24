import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "./IMoving";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Tell of a frame that it stands where it is. */
export function restMotion(at: IAutoMovieRigidTransform): IMoving {
  return { at, velocity: { linear: ZERO, angular: ZERO } };
}
