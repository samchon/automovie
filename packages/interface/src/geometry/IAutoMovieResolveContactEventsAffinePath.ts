import type { IAutoMovieMotionInterval } from "../motion/IAutoMovieMotionInterval";
import type { IAutoMovieRigidTransform } from "./IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "./IAutoMovieVector3";

/** Fixed orientation and constant world velocity on a closed covered span. */
export interface IAutoMovieResolveContactEventsAffinePath {
  readonly type: "affine";
  readonly interval: IAutoMovieMotionInterval;
  /** Parent transform at the span's start. */
  readonly origin: IAutoMovieRigidTransform;
  /** World metres per second. Zero gives a world hold. */
  readonly velocity: IAutoMovieVector3;
}
