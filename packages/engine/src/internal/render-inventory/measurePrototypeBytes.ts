import type { IAutoMovieRenderPrototypeCost } from "@automovie/interface";

import { AutoMovieEngineIndexBytes } from "../../render/AutoMovieEngineIndexBytes";
import { AutoMovieEngineNormalBytes } from "../../render/AutoMovieEngineNormalBytes";
import { AutoMovieEnginePositionBytes } from "../../render/AutoMovieEnginePositionBytes";
import { AutoMovieEngineUvBytes } from "../../render/AutoMovieEngineUvBytes";

/**
 * Device bytes one instanced prototype's own buffers occupy.
 */
export function measurePrototypeBytes(cost: IAutoMovieRenderPrototypeCost): number {
  return (
    cost.vertices *
      (AutoMovieEnginePositionBytes +
        AutoMovieEngineNormalBytes +
        AutoMovieEngineUvBytes) +
    cost.triangles * 3 * AutoMovieEngineIndexBytes
  );
}
