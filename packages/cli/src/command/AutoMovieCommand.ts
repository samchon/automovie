import type { IAutoMovieAddCommand } from "./IAutoMovieAddCommand";
import type { IAutoMovieBuildCommand } from "./IAutoMovieBuildCommand";
import type { IAutoMovieCandidateCommand } from "./IAutoMovieCandidateCommand";
import type { IAutoMovieCaptureCommand } from "./IAutoMovieCaptureCommand";
import type { IAutoMovieCheckCommand } from "./IAutoMovieCheckCommand";
import type { IAutoMovieCreateCommand } from "./IAutoMovieCreateCommand";
import type { IAutoMovieHelpCommand } from "./IAutoMovieHelpCommand";
import type { IAutoMovieInspectCommand } from "./IAutoMovieInspectCommand";
import type { IAutoMovieMotionTakeCommand } from "./IAutoMovieMotionTakeCommand";
import type { IAutoMoviePhysicsCommand } from "./IAutoMoviePhysicsCommand";
import type { IAutoMovieRenderCommand } from "./IAutoMovieRenderCommand";
import type { IAutoMovieReviewCommand } from "./IAutoMovieReviewCommand";
import type { IAutoMovieTestCommand } from "./IAutoMovieTestCommand";
import type { IAutoMovieVersionCommand } from "./IAutoMovieVersionCommand";

/**
 * Result of parsing the command name and its outer arguments. Narrow it by
 * `command` before reading variant-specific fields.
 *
 * Help and version carry only their command. Create and add carry an admitted
 * target and scaffold options. Production commands carry their remaining tokens
 * for their own option readers.
 */
export type AutoMovieCommand =
  | IAutoMovieHelpCommand
  | IAutoMovieVersionCommand
  | IAutoMovieCreateCommand
  | IAutoMovieAddCommand
  | IAutoMovieCaptureCommand
  | IAutoMovieInspectCommand
  | IAutoMovieRenderCommand
  | IAutoMovieReviewCommand
  | IAutoMovieCheckCommand
  | IAutoMoviePhysicsCommand
  | IAutoMovieMotionTakeCommand
  | IAutoMovieCandidateCommand
  | IAutoMovieTestCommand
  | IAutoMovieBuildCommand;
