import type { IAutoMovieMotionRigidWatchCrossing } from "./IAutoMovieMotionRigidWatchCrossing";
import type { IAutoMovieMotionRigidWatchToppling } from "./IAutoMovieMotionRigidWatchToppling";

/** What to report about loose bodies. */
export type IAutoMovieMotionRigidWatch =
  | IAutoMovieMotionRigidWatchCrossing
  | IAutoMovieMotionRigidWatchToppling;
