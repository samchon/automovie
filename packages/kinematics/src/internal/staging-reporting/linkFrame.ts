import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";

/** The frame of a link of a body, or that of the world for a body of -1. */
export function linkFrame(
  body: number,
  link: number,
): IAutoMovieResolvedFrameFixed {
  return {
    type: "fixed",
    body,
    link,
    site: -1,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}
