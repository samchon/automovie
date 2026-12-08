import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Bones } from "./Bones";
import type { IPinned } from "./IPinned";

/**
 * A foot's pin, at the posture's root, its bones, the foot and the lower leg.
 */
export type Pin = (
  root: IAutoMovieVector3,
  bones: Bones,
  ankle: IAutoMovieResolvedBone,
  knee: IAutoMovieResolvedBone,
) => IPinned;
