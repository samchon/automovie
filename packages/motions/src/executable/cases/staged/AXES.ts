import type { IAutoMovieVector3 } from "@automovie/interface";

/** Directions of the world and of everybody who faces +Z in it. */
export const AXES: Readonly<Record<"left" | "right" | "up" | "down" | "ahead" | "back", IAutoMovieVector3>> = {
  left: { x: 1, y: 0, z: 0 },
  right: { x: -1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
  down: { x: 0, y: -1, z: 0 },
  ahead: { x: 0, y: 0, z: 1 },
  back: { x: 0, y: 0, z: -1 },
};
