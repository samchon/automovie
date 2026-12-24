import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFinding } from "./IFinding";

/** What a look at a movement has found. */
export interface IFindings {
  /** Everything that is not met, in order of time and then of the statements. */
  readonly violations: readonly IFinding[];

  /** Everything that is met. */
  readonly holds: readonly AutoMovieKinematicsBaseChecking.IHold[];

  /** Everything that could not be tested. */
  readonly untested: readonly AutoMovieKinematicsBaseChecking.IUntested[];
}
