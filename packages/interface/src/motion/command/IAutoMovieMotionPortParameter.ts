import type { IAutoMovieMotionBinding } from "./IAutoMovieMotionBinding";
import type { IAutoMovieMotionReceive } from "./IAutoMovieMotionReceive";

/** An input supplied by name or from a compatible output. */
export interface IAutoMovieMotionPortParameter {
  readonly type:
    | Exclude<IAutoMovieMotionBinding["type"], "seconds" | "scalar">
    | IAutoMovieMotionReceive["kind"];
  readonly name: string;
}
