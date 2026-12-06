import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Half a turn about a frame's own +Z, which opposes a contact goal's effector
 * to its site (`IAutoMovieMotionGoal.align`).
 */
export const OPPOSED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 1, w: 0 },
};
