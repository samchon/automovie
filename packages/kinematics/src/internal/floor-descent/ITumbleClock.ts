import type { IAutoMovieJointPose, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { rollEnvelope } from "./rollEnvelope";

/** A transverse roll measured before it is played, so the next route starts at its exit. */
export interface ITumbleClock {
  readonly entry: IAutoMovieRigidTransform;
  readonly exit: IAutoMovieRigidTransform;

  /** Signed whole turns, forward when positive. */
  readonly turns: number;

  /** The middle of the ankles in the tuck, from the root. */
  readonly folded: IAutoMovieVector3;
  readonly joints: readonly IAutoMovieJointPose[];
  readonly envelope: ReturnType<typeof rollEnvelope>;
}
