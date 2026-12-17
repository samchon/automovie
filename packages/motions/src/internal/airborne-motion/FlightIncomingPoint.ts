import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

export type FlightIncomingPoint = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieVector3;
