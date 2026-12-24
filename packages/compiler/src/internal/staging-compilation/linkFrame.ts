import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";

import { WORLD } from "./WORLD";

/** The own axes of one link as a frame. A body of -1 is the world. */
export function linkFrame(
  body: number,
  link: number,
): IAutoMovieResolvedFrameFixed {
  return { type: "fixed", body, link, site: -1, transform: WORLD.at };
}
