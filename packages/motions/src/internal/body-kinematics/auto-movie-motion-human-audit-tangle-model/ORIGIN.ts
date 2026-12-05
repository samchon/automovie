import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The identity pose: a segment's own frame.
 */
export const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
