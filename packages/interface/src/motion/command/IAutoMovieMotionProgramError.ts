import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** A declaration or binding failure before an action has a performer or instance. */
export interface IAutoMovieMotionProgramError extends IAutoMovieConstraintError {
  /** Diagnostic label or command path. During admission use the enclosing definition if needed. */
  readonly origin: string;

  /** Reached invocation and iteration address, absent during static admission. */
  readonly occurrence?: IAutoMovieMotionOccurrence;

  /** Underlying physical finding for an activated law, when present. */
  readonly source?: IAutoMovieConstraintError;
}
