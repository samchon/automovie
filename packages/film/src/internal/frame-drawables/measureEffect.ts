import { AutoMovieGeometryUvBytes } from "@automovie/geometry";
import type { IAutoMovieCompiledEffect } from "@automovie/interface";

import type { IFrameDrawable } from "./IFrameDrawable";
import { meshBytes } from "./meshBytes";

/**
 * Measure an effect at its cap: its shape, or a card of four vertices, drawn
 * once for each particle. A frame may draw fewer.
 */
export function measureEffect(
  owner: string,
  effect: IAutoMovieCompiledEffect,
): IFrameDrawable.IMeasure {
  const cap: number = effect.recipe.budget.maxParticles;
  const { shape, material } = effect.recipe.particle;
  const vertices: number = shape ? shape.positions.length / 3 : 4;
  const triangles: number = shape
    ? (shape.indices?.length ?? vertices) / 3
    : 2;
  return {
    costs: {
      geometryBytes: meshBytes(vertices, triangles, AutoMovieGeometryUvBytes),
      triangles: cap * triangles,
      vertices: cap * vertices,
      drawCalls: 1,
      instanceSlots: cap,
      nodes: 1,
    },
    materials: [{ material: material ?? null, owner, cited: `effect "${effect.id}"` }],
    gap: null,
  };
}
