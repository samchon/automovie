import type {
  IAutoMovieMotionHumanFlightRotated,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

export interface IFlightRotationTurn {
  measure: IAutoMovieMotionHumanFlightRotated;
  closed: number;
  apex: number;
  open: number;
  read: (time: number) => IAutoMovieMotionHumanPosture;
}
