import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { FlightIncomingPoint } from "./FlightIncomingPoint";

export interface IFlightIncoming {
  posture: IAutoMovieMotionHumanPosture;
  motion: ((point: FlightIncomingPoint) => IAutoMovieVector3) | undefined;
}
