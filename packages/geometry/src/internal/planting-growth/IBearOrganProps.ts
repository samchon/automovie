import type {
  IAutoMoviePlantingOrgan,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One organ and the grown branch that bears it. */
export interface IBearOrganProps {
  /** The organ. */
  organ: IAutoMoviePlantingOrgan;

  /** The recipe's seed. */
  seed: number;

  /** The branch's id. */
  branch: string;

  /** The seed key of this organ on this branch. */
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

  /** How many the branch bears, spread evenly over its length. */
  count: number;
}
