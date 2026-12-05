import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * The segment of the arm a collider shape rides on.
 */
export type HumanArmTrajectoryShapeOwnersOwner =
  IAutoMovieMotionHumanArmGeometry.IFrame["colliders"][number]["owner"];
