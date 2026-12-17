import type { IAutoMovieEnvironmentEntryPassage } from "./IAutoMovieEnvironmentEntryPassage";
import type { IAutoMovieEnvironmentEntryPlaced } from "./IAutoMovieEnvironmentEntryPlaced";

/** One thing in an environment: placed by its own frame, or by its two ends. */
export type IAutoMovieEnvironmentEntry =
  | IAutoMovieEnvironmentEntryPlaced
  | IAutoMovieEnvironmentEntryPassage;
