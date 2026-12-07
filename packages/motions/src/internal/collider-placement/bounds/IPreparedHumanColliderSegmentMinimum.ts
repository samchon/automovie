import type { IAutoMovieResolvedBone } from "@automovie/interface";

export interface IPreparedHumanColliderSegmentMinimum {
  index: number;
  minimum(bone: IAutoMovieResolvedBone): number;
}
