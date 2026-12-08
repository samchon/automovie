import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The identity frame.
 */
export const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
