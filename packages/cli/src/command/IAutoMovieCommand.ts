import type { IAutoMovieAddCommand } from "./IAutoMovieAddCommand";
import type { IAutoMovieBuildCommand } from "./IAutoMovieBuildCommand";
import type { IAutoMovieCandidateCommand } from "./IAutoMovieCandidateCommand";
import type { IAutoMovieCaptureCommand } from "./IAutoMovieCaptureCommand";
import type { IAutoMovieCheckCommand } from "./IAutoMovieCheckCommand";
import type { IAutoMovieCreateCommand } from "./IAutoMovieCreateCommand";
import type { IAutoMovieDoctorCommand } from "./IAutoMovieDoctorCommand";
import type { IAutoMovieExportCommand } from "./IAutoMovieExportCommand";
import type { IAutoMovieHelpCommand } from "./IAutoMovieHelpCommand";
import type { IAutoMovieInspectCommand } from "./IAutoMovieInspectCommand";
import type { IAutoMovieMotionTakeCommand } from "./IAutoMovieMotionTakeCommand";
import type { IAutoMoviePhysicsCommand } from "./IAutoMoviePhysicsCommand";
import type { IAutoMovieRenderCommand } from "./IAutoMovieRenderCommand";
import type { IAutoMovieReviewCommand } from "./IAutoMovieReviewCommand";
import type { IAutoMovieTestCommand } from "./IAutoMovieTestCommand";
import type { IAutoMovieVersionCommand } from "./IAutoMovieVersionCommand";

/**
 * A parsed CLI request. Production commands retain their unparsed arguments.
 */
export type IAutoMovieCommand =
  | IAutoMovieHelpCommand
  | IAutoMovieVersionCommand
  | IAutoMovieCreateCommand
  | IAutoMovieAddCommand
  | IAutoMovieCaptureCommand
  | IAutoMovieInspectCommand
  | IAutoMovieRenderCommand
  | IAutoMovieReviewCommand
  | IAutoMovieCheckCommand
  | IAutoMovieDoctorCommand
  | IAutoMovieExportCommand
  | IAutoMoviePhysicsCommand
  | IAutoMovieMotionTakeCommand
  | IAutoMovieCandidateCommand
  | IAutoMovieTestCommand
  | IAutoMovieBuildCommand;
