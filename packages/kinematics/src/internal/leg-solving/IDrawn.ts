import type { IAutoMovieStagingCompilation } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";

/** A finished motion with everything in it that is not as declared. */
export interface IDrawn {
  /** The motion with its report. */
  readonly compilation: IAutoMovieStagingCompilation;

  /** The reading and the times that it was played from. Absent where every body only stands. */
  readonly timed?: Pick<ITimed, "staging" | "schedule">;

  /** What is to be said about it. */
  readonly findings: readonly IPasses.IFinding[];
}
