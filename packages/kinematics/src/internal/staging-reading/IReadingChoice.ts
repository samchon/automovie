import type { IAutoMovieResolvedChoice } from "@automovie/interface";

import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingTrial } from "./IReadingTrial";

/** A choice that nothing has decided yet, with all that it could cause. */
export interface IReadingChoice {
  /** The choice itself. */
  readonly entry: IReadingEntry;

  /** When each group can be taken. */
  readonly when: IAutoMovieResolvedChoice["when"];

  /** Each group as if it had been taken. */
  readonly trials: readonly IReadingTrial[];
}
