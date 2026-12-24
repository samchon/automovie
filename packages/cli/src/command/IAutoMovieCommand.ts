import type { IAutoMovieAddCommand } from "./IAutoMovieAddCommand";
import type { IAutoMovieCreateCommand } from "./IAutoMovieCreateCommand";
import type { IAutoMovieHelpCommand } from "./IAutoMovieHelpCommand";
import type { IAutoMovieProductionCommand } from "./IAutoMovieProductionCommand";
import type { IAutoMovieVersionCommand } from "./IAutoMovieVersionCommand";

/** A parsed CLI request: one the launcher runs itself, or one it forwards. */
export type IAutoMovieCommand =
  | IAutoMovieHelpCommand
  | IAutoMovieVersionCommand
  | IAutoMovieCreateCommand
  | IAutoMovieAddCommand
  | IAutoMovieProductionCommand;
