import type { IAutoMovieStagedSampleAbsent } from "./IAutoMovieStagedSampleAbsent";
import type { IAutoMovieStagedSamplePresent } from "./IAutoMovieStagedSamplePresent";

/** One body in a sample. */
export type IAutoMovieStagedSampleBody =
  | IAutoMovieStagedSamplePresent
  | IAutoMovieStagedSampleAbsent;
