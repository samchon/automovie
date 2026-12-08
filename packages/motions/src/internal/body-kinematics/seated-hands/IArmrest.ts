import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One hand resting on an armrest: its side, its hand's bone and its goal at a
 * posture.
 */
export interface IArmrest {
  side: AutoMovieHumanSide;
  hand: number;
  goal: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal;
}
