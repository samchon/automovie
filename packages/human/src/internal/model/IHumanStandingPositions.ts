import type {
  AutoMovieHumanJointName,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Where the joints of a standing person lie. */
export interface IHumanStandingPositions {
  readonly centres: ReadonlyMap<AutoMovieHumanJointName, IAutoMovieVector3>;
  /** Far ends of the segments, for each joint that something follows. */
  readonly tips: ReadonlyMap<AutoMovieHumanJointName, IAutoMovieVector3>;
}
