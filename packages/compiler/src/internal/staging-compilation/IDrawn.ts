import type { IAutoMovieStagingCompilation } from "@automovie/interface";

import type { IPasses } from "./IPasses";

/** A finished motion with everything in it that is not as declared. */
export interface IDrawn {
  /** The motion with its report. */
  readonly compilation: IAutoMovieStagingCompilation;

  /** What is to be said about it. */
  readonly findings: readonly IPasses.IFinding[];
}
