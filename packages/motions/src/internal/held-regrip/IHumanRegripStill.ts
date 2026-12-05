import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * The arm goal and hand frame a still hand keeps.
 */
export interface IHumanRegripStill {
  hand: IAutoMovieRigidTransform;
  goal: IAutoMovieHumanLimbGoal;
}
