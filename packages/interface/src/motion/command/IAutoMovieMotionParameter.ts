import type { IAutoMovieMotionBinding } from "./IAutoMovieMotionBinding";
import type { IAutoMovieMotionReceive } from "./IAutoMovieMotionReceive";

/** One required local binding. The type restricts its consumers. */
export interface IAutoMovieMotionParameter {
  /** Movement outcomes require a caller. Only external bindings may appear at a root. */
  readonly type: IAutoMovieMotionBinding["type"] | IAutoMovieMotionReceive["kind"];

  /** Unique name within this definition. */
  readonly name: string;
}
