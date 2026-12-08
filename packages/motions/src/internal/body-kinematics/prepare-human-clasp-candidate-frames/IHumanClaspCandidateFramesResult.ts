import type { IAutoMovieResolvedBones } from "@automovie/interface";

/**
 * The record of `IHumanClaspCandidateFramesResult`'s site.
 */
export type IHumanClaspCandidateFramesResult = {
  /**
   * Indices into `reaches` admitted by reach and by the lowest attained
   * upper-arm band.
   */
  indices: number[];
  /**
   * Lower arm, hand and digit frames of each admitted fit, world metres, in the
   * order of `indices`.
   */
  bones: IAutoMovieResolvedBones[];
};
