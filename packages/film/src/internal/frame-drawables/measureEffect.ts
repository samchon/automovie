import { AutoMovieGeometryUvBytes } from "@automovie/geometry";
import type { IAutoMovieCompiledEffect } from "@automovie/interface";

import type { IFrameDrawable } from "./IFrameDrawable";
import { meshBytes } from "./meshBytes";

/**
 * Measure an effect at its cap: one plane of four vertices, drawn once for each
 * particle. A frame may draw fewer.
 */
export function measureEffect(
  owner: string,
  effect: IAutoMovieCompiledEffect,
): IFrameDrawable.IMeasure {
  const cap: number = effect.recipe.budget.maxParticles;
  return {
    costs: {
      geometryBytes: meshBytes(4, 2, AutoMovieGeometryUvBytes),
      triangles: cap * 2,
      vertices: cap * 4,
      drawCalls: 1,
      instanceSlots: cap,
      nodes: 1,
    },
    materials: [{ material: null, owner, cited: `effect "${effect.id}"` }],
    gap: null,
  };
}
