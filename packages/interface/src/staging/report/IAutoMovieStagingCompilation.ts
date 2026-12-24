import type { IAutoMovieStagedMotion } from "../compiled/IAutoMovieStagedMotion";
import type { IAutoMovieStagingReport } from "./IAutoMovieStagingReport";

/** A compiled staging: what is played and what is known about it. */
export interface IAutoMovieStagingCompilation {
  /** What is played. */
  readonly motion: IAutoMovieStagedMotion;

  /** What was asked and reached. */
  readonly report: IAutoMovieStagingReport;
}
