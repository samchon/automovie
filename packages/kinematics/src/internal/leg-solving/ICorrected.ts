import type {
  IAutoMovieResolvedSpan,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import type { ISpanWork } from "../span-correcting/ISpanWork";
import type { ILook } from "./ILook";
import type { IMovement } from "./IMovement";
import type { IRetimed } from "./IRetimed";

/** A movement after its corrections, with what is still to be said about them. */
export interface ICorrected {
  /** The movement as it is played. */
  readonly movement: IMovement;

  /** The spans that were corrected, with their solved seconds. */
  readonly works: readonly ISpanWork[];

  /** The last check of this movement, with what it was asked of. */
  readonly look: ILook;

  /** How often its spans have grown after they were chosen first. */
  readonly grown: number;

  /** Those that came of it. A later round of the same step begins with them. */
  readonly larger: readonly IAutoMovieResolvedSpan[];

  /** Work that stopped at its number of rounds. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];

  /** New times that were asked for before anything was corrected. Then nothing was. Absent, there are none. */
  readonly next?: IRetimed;
}
