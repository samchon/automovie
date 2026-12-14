import type { IArticulatedMotion } from "./IArticulatedMotion";

/* A joint that adds no motion. */
export const STILL_JOINT: IArticulatedMotion = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
