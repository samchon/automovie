import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";

/** Create an empty request-scoped prepared layout table. */
export function createPreparedLayouts(): IPopulationPreparedLayouts {
  return {
    places: new Map(),
    layoutPlaces: new Map(),
    scatters: new Map(),
    grids: new Map(),
  };
}
