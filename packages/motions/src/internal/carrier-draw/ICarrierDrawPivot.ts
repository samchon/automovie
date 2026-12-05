import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * A pulled carrier's pivot: the frames its slide and turn about its hanger
 * give.
 */
export interface ICarrierDrawPivot {
  /**
   * The drawn object's world frame at a share of the pivot and a slider
   * travel, metres.
   */
  blade(ratio: number, travel: number): IAutoMovieRigidTransform;
  /**
   * A frame carried rigidly with the carrier by a share of the pivot: the
   * pulling hand's wrist.
   */
  carry(
    frame: IAutoMovieRigidTransform,
    ratio: number,
  ): IAutoMovieRigidTransform;
}
