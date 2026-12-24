import type { IMoving } from "./IMoving";

/** The axes of the world, which stand still. */
export const WORLD: IMoving = {
  at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
};
