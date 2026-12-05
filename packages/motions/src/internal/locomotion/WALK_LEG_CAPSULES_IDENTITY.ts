import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The identity frame a shape's distance is read in.
 */
export const WALK_LEG_CAPSULES_IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
