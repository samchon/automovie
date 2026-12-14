import type { IAutoMovieClip } from "@automovie/interface";

import type { ICutBoundaryRead } from "./ICutBoundaryRead";

/** The distinct clip lists and reads a set of cut demands needs. */
export interface ICutBoundaryPlan {
  /** Each distinct clip list once, in first-demand order. */
  sources: (readonly IAutoMovieClip[])[];

  /** Each distinct read once, in first-demand order. */
  reads: ICutBoundaryRead[];

  /** Index among {@link reads} of each demand's outgoing read. */
  left: number[];

  /** Index among {@link reads} of each demand's incoming read. */
  right: number[];
}
