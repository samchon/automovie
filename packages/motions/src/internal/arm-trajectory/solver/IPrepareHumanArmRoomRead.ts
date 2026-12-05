import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * A pose's bones and placed segments, as `preparePoseBones` and
 * `HumanColliderPlacement` give them.
 */
export interface IPrepareHumanArmRoomRead {
  /**
   * Each bone's frame.
   */
  bones: IAutoMovieResolvedBones;
  /**
   * The placed segments, in the profile's order.
   */
  placed: IAutoMovieMotionHumanColliders.IPlaced[];
}
