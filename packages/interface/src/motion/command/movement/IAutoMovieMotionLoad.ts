import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";

/**
 * A separate entity that rides a link between two cues. It keeps the offset it
 * is taken with and stays where it is let go.
 */
export interface IAutoMovieMotionLoad {
  /** The carried entity. */
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;

  /** Its world pose before it is taken. */
  readonly placement: IAutoMovieRigidTransform;

  /** The link it rides. */
  readonly holder: string;

  /** The carrier's cue at which it is taken. */
  readonly take: string;

  /** The carrier's later cue at which it is let go. */
  readonly release: string;
}
