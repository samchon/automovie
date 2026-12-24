import type { IAutoMovieResolvedSpan, IAutoMovieStagingReportRound } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { IMovement } from "./IMovement";
import type { ISpanWork } from "./ISpanWork";

/** A movement after its corrections, with what is still to be said about them. */
export interface ICorrected {
  /** The movement as it is played. */
  readonly movement: IMovement;

  /** The spans that were corrected, with their solved seconds. */
  readonly works: readonly ISpanWork[];

  /** What the last check of this movement has found. */
  readonly checked: AutoMovieKinematicsBaseChecking.IChecked;

  /** How often its spans have grown after they were chosen first. */
  readonly grown: number;

  /** Those that came of it. A later round of the same step begins with them. */
  readonly larger: readonly IAutoMovieResolvedSpan[];

  /** Work that stopped at its number of rounds. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];
}
