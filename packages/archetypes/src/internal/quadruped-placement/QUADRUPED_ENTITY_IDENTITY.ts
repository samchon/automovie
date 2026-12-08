import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The world origin. */
export const QUADRUPED_ENTITY_IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
