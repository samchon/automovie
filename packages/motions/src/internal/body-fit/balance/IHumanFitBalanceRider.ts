import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A corner of the base: a bearing point riding its bone, which moves with the
 * posture as the centre does.
 */
export interface IHumanFitBalanceRider {
  /**
   * The bone the point rides.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The point in the bone's frame, metres.
   */
  local: IAutoMovieVector3;

  /**
   * The point in the world at the reading, metres.
   */
  world: IAutoMovieVector3;
}
