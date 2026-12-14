import type { IAutoMovieRigidTransform } from "@automovie/interface";

/* The world origin as a pose's root. */
export const ORIGIN_RIGID_TRANSFORM: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
