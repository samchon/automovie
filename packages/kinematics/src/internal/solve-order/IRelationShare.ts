import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingCurve,
} from "@automovie/interface";

import type { IRelationShareChange } from "./IRelationShareChange";

/** Share of `a` in the place of `b`: a number, a stated curve or a change of the lead. */
export type IRelationShare =
  | number
  | AutoMovieResolvedNumbers<IAutoMovieStagingCurve>
  | IRelationShareChange;
