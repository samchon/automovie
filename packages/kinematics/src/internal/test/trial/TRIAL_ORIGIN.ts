import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** No shift and no turn. */
export const TRIAL_ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
