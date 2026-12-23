import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionMovementLegged } from "./IAutoMovieMotionMovementLegged";

/**
 * Plan footfalls from measurements independently of a rig.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementFootfalls extends IAutoMovieMotionMovementLegged.ITravel {
  readonly type: "footfalls";
  readonly body: IAutoMovieMotionLegged.IBody;
  readonly model?: never;
  readonly tempo?: never;
}
