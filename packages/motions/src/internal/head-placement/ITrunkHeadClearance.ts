import type {
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ITrunkHeadComparison } from "./ITrunkHeadComparison";

/** One bound film-time head reader and both consumers of a displayed sample. */
export interface ITrunkHeadClearance {
  read: (film: number) => IAutoMovieResolvedBones;
  frame: (shown: IAutoMovieResolvedBones) => IAutoMovieRigidTransform;
  compare: (shown: IAutoMovieResolvedBones) => ITrunkHeadComparison;
}
