import type { IAutoMovieRenderPrototypeCost } from "@automovie/interface";

import { AutoMovieCoreIndexBytes } from "../../render/AutoMovieCoreIndexBytes";
import { AutoMovieCoreNormalBytes } from "../../render/AutoMovieCoreNormalBytes";
import { AutoMovieCorePositionBytes } from "../../render/AutoMovieCorePositionBytes";
import { AutoMovieCoreUvBytes } from "../../render/AutoMovieCoreUvBytes";

/**
 * Device bytes one instanced prototype's own buffers occupy.
 */
export function measurePrototypeBytes(
  cost: IAutoMovieRenderPrototypeCost,
): number {
  return (
    cost.vertices *
      (AutoMovieCorePositionBytes +
        AutoMovieCoreNormalBytes +
        AutoMovieCoreUvBytes) +
    cost.triangles * 3 * AutoMovieCoreIndexBytes
  );
}
