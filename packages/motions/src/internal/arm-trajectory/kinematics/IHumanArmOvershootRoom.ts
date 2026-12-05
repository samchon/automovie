import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmOvershootRoomShape } from "./IHumanArmOvershootRoomShape";

/**
 * What a reading reads of its colliders besides the elbow and the wrist.
 */
export interface IHumanArmOvershootRoom {
  /**
   * The chest's collider, whose median plane the elbow keeps its side of;
   * none for a rig without one.
   */
  chest: IAutoMovieMotionHumanColliders.IPlaced | undefined;

  /**
   * The chest's outward axis on the arm's side, world; unused without a
   * chest.
   */
  out: IAutoMovieVector3;

  /**
   * Whether the other arm's colliders are among the trunk's.
   */
  present: boolean;

  /**
   * The trunk's shapes, then the others', then the rests', each with its
   * frame.
   */
  shapes: IHumanArmOvershootRoomShape[];
}
