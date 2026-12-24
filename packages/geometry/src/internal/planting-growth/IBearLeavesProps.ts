import type {
  IAutoMoviePlantingDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One grown branch whose leaves are borne. */
export interface IBearLeavesProps {
  /** The recipe. */
  domain: IAutoMoviePlantingDomain;

  /** The branch's id. */
  branch: string;

  /** The branch's level, zero for the trunk. */
  level: number;

  /** The branch's seed key. */
  key: number;

  /** The branch's base. */
  base: IAutoMovieVector3;

  /** The branch's unit axis. */
  axis: IAutoMovieVector3;

  /** The grown length in metres, after any pruning. */
  length: number;

  /** The branch's radius at its base, metres. */
  radiusStart: number;

  /** The branch's radius at the end of its grown length, metres. */
  radiusEnd: number;

  /** The leaves that the branch bears, spread evenly over its length. */
  count: number;
}
