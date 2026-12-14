import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The identity pose that reads a shape in its own frame. */
export const PHYSICAL_COLLIDER_CORNERS_LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
