import type {
  IAutoMovieResolvedMass,
  IAutoMovieStagingHeld,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";

/** What every part of a report reads. */
export interface IReportBasis {
  /** The finished motion with its staging, its seconds and the motion before the corrections. */
  readonly context: IMeasureContext;

  /** The movements of the common masses, which tell when nothing bears a body. */
  readonly masses: readonly IAutoMovieResolvedMass[];

  /** What the solves found to stand against a statement. */
  readonly held: readonly IAutoMovieStagingHeld[];
}
