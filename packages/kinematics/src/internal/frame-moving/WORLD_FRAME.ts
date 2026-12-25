import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";

/** The axes of the world as a frame. */
export const WORLD_FRAME: IAutoMovieResolvedFrameFixed = {
  type: "fixed",
  body: -1,
  link: -1,
  site: -1,
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};
