import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A staged windmill delivery of a rigid sports ball from ground support. */
export interface IWindmillSportBallThrow {
  /** The hand entering with sole custody of the ball. */
  side: AutoMovieHumanSide;
  /** The held sports ball. */
  ball: string;
  /** Lead-foot travel along the entered heading, metres. */
  stride: number;
  /** World point ahead of the pitcher through which the ball's centre passes. */
  target: IAutoMovieVector3;
}
