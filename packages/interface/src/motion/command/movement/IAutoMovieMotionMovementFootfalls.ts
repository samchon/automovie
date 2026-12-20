import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionMovementLegged } from "./IAutoMovieMotionMovementLegged";

/** Plan footfalls from measurements independently of a rig. */
export interface IAutoMovieMotionMovementFootfalls extends IAutoMovieMotionMovementLegged.ITravel {
  readonly type: "footfalls";
  readonly body: IAutoMovieMotionLegged.IBody;
  readonly model?: never;
  readonly tempo?: never;
}
