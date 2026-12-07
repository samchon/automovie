import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * The arm's fit to the bound grasp at a second: its goal, its hand and the
 * site's rotation.
 */
export interface IHumanTravelLeafHoldsLostFit {
  goal: IAutoMovieHumanLimbGoal;
  bone: IAutoMovieResolvedBone;
  turn: IAutoMovieQuaternion;
}
