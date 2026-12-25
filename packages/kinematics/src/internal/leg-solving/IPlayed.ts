import type {
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";

/** The movement of a whole staging, with what is to be said about how it came about. */
export interface IPlayed {
  readonly type: "played";

  /** The movement as it is played. */
  readonly movement: IMovement;

  /** The frames of the bases alone that it was worked out with. */
  readonly tracks: ITimed["tracks"];

  /** What the last look at it has found. */
  readonly checked: AutoMovieKinematicsBaseChecking.IChecked;

  /** What stood against a statement where a pose was solved or a mass was moved. */
  readonly held: readonly IAutoMovieStagingHeld[];

  /** Work that stopped at its number of rounds. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];

  /** What was decided for the author. */
  readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}
