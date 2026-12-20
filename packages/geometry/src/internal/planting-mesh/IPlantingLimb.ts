import type {
  IAutoMoviePlantingBranch,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Branches drawn as one sweep, from the first one's base to the last one's tip. */
export interface IPlantingLimb {
  /** The joined branches, in order. */
  branches: IAutoMoviePlantingBranch[];

  /** Flat sides around it. */
  sides: number;

  /** Centre of every ring, metres. */
  points: IAutoMovieVector3[];

  /** Radius of every ring, metres. */
  radii: number[];

  /** Whether its base shows, as no drawn branch holds it. */
  rooted: boolean;
}
