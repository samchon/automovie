import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

export interface IPreparedPoseBoneReaders {
  /**
   * The demanded bones, parent first.
   */
  list: (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ) => IAutoMovieResolvedBone[];

  /**
   * The demanded bones by their fixed index.
   */
  map: (
    articulations: Float64Array,
    root: IAutoMoviePose["root"],
  ) => IAutoMovieResolvedBones;
}
