import { AutoMovieEngineIndexBytes } from "../../render/AutoMovieEngineIndexBytes";
import { AutoMovieEngineNormalBytes } from "../../render/AutoMovieEngineNormalBytes";
import { AutoMovieEnginePositionBytes } from "../../render/AutoMovieEnginePositionBytes";
import { AutoMovieEngineUvBytes } from "../../render/AutoMovieEngineUvBytes";
import type { IAutoMovieRenderPrototypeCost } from "@automovie/interface";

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
