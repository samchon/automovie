import type { IFilmFinding } from "./IFilmFinding";

/** The findings of all steps that make one value, in the order of the steps. */
export interface IFindings {
  readonly errors: IFilmFinding[];
  readonly warnings: IFilmFinding[];
}
