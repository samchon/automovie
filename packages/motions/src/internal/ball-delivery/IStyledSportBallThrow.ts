import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An aimed one-handed delivery of a held sports ball. */
export interface IStyledSportBallThrow {
  /** The throwing hand; the performer's dominant hand when absent. */
  side?: AutoMovieHumanSide;
  /** A portable sphere already held by this hand alone. */
  ball: string;
  /**
   * The style sets the release height, the release angle and the time to
   * release, each varied by the thrower's skill and the take.
   */
  style: "overarm" | "underarm" | "toss";
  /** Where the ball's centre is meant to pass, in world metres. */
  target: IAutoMovieVector3;
}
