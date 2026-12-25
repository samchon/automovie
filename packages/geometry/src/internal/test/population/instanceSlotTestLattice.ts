import type { IAutoMoviePopulationMembers } from "@automovie/interface";
import { instanceSlotTestPlacement as placement } from "./instanceSlotTestPlacement";

/**
 * Preserve the original eight-member grid of two layers of two by two.
 */
export function instanceSlotTestLattice(): IAutoMoviePopulationMembers {
  return placement({
    count: 8,
    facingDeg: 0,
    anchor: { x: 0, y: 0, z: 0 },
    layout: {
      kind: "grid",
      rows: 2,
      columns: 2,
      layers: 2,
      spacing: { x: 1, y: 2, z: 3 },
    },
  });
}
