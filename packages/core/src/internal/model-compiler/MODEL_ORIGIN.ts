import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The frame every part starts at, shared and never written. */
export const MODEL_ORIGIN: IAutoMovieRigidTransform = Object.freeze({
  position: Object.freeze({ x: 0, y: 0, z: 0 }),
  rotation: Object.freeze({ x: 0, y: 0, z: 0, w: 1 }),
});
