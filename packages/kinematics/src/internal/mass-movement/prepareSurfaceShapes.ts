import type { IAutoMovieRigSolidGround } from "@automovie/interface";
import { cutConvex } from "./cutConvex";
import type { IGroundCache } from "./IGroundCache";
import type { ISurfaceShapes } from "./ISurfaceShapes";
import { groundCacheOf } from "./groundCacheOf";

/** Share local patch decomposition and terrain data within one contact reader or course. */
export function prepareSurfaceShapes(): ISurfaceShapes {
  const patches = new Map<Parameters<typeof cutConvex>[0], ReturnType<typeof cutConvex>>();
  const grounds = new Map<IAutoMovieRigSolidGround["ground"], IGroundCache>();
  return {
    parts: (outline) => {
      let parts = patches.get(outline);
      if (!parts) patches.set(outline, parts = cutConvex(outline));
      return parts;
    },
    terrain: (ground) => {
      let prepared = grounds.get(ground);
      if (!prepared) grounds.set(ground, prepared = groundCacheOf(ground));
      return prepared;
    },
  };
}
