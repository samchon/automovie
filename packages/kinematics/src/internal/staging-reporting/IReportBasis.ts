import type {
  IAutoMovieResolvedMass,
  IAutoMovieResolvedReads,
  IAutoMovieStagingHeld,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { prepareInstants } from "./prepareInstants";

/** What every part of a report reads. */
export interface IReportBasis extends Pick<
  AutoMovieKinematicsStagingReporting.IProps,
  "missedEvents"
> {
  /** The finished motion with its staging, its seconds and the motion before the corrections. */
  readonly context: IMeasureContext;

  /** The durations and missed events of each instant in this report. */
  readonly instants?: ReturnType<typeof prepareInstants>;

  /** What each statement depends on. */
  readonly reads: IAutoMovieResolvedReads;

  /** The movements of the common masses, which tell when nothing bears a body. */
  readonly masses: readonly IAutoMovieResolvedMass[];

  /** Where the ways and the additions on frames lead their frames in the world. */
  readonly wanted: readonly AutoMovieKinematicsBaseChecking.IWanted[];

  /** What the solves found to stand against a statement. */
  readonly held: readonly IAutoMovieStagingHeld[];
}
