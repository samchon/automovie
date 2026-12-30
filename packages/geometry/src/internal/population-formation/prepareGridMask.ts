import type { IAutoMoviePopulationLayoutGrid } from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import { gridPlaces } from "./gridPlaces";

/** Resolve an outlined lattice from the permitted ordinals of just its base layer. */
export function prepareGridMask(
  layout: IAutoMoviePopulationLayoutGrid,
  prepared?: IPopulationPreparedLayouts,
): { readonly count: number; readonly at: (slot: number) => number | undefined } | null {
  const places: readonly number[] | null = prepared === undefined
    ? gridPlaces(layout, true)
    : prepared.grid(layout);
  if (places === null) return null;
  const stride: number = layout.rows * layout.columns;
  const count: number = places.length * (layout.layers ?? 1);
  return {
    count,
    at: (slot): number | undefined => {
      if (slot < 0 || slot >= count) return undefined;
      const layer: number = Math.floor(slot / places.length);
      return layer * stride + places[slot - layer * places.length]!;
    },
  };
}
