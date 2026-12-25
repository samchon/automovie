import type { IHumanSkinPlane } from "./IHumanSkinPlane";

/** The level plane of the prepared neutral skin, which looks along `+X` with its right at `+Z`. */
export const HUMAN_SKIN_PLANE: IHumanSkinPlane = {
  left: { x: 0, y: 0, z: -1 },
  front: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
};
