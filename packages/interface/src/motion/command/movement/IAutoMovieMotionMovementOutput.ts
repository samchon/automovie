import type { IAutoMovieCompilerLocated } from "../../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieConstraintError } from "../../../errors/IAutoMovieConstraintError";
import type { IAutoMovieMotionError } from "../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../errors/IAutoMovieResult";
import type { IAutoMovieMotionOccurrence } from "../IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionMoved } from "./IAutoMovieMotionMoved";

/** The requested result of one declared movement. */
export interface IAutoMovieMotionMovementOutput {
  /** The result category. */
  readonly type: "movement";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** The prepared movement, or its findings with whatever can still play. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionMoved,
    IAutoMovieCompilerLocated<IAutoMovieConstraintError | IAutoMovieMotionError>,
    IAutoMovieMotionMoved | null
  >;
}
