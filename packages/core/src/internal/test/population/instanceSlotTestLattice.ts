import type { IAutoMovieInstanceSetPlacement } from "@automovie/interface";
import { instanceSlotTestPlacement as placement } from "./instanceSlotTestPlacement";

/**
 * Preserve the original eight-member two-by-two-by-two lattice input.
 */
export function instanceSlotTestLattice(): IAutoMovieInstanceSetPlacement {
  return placement({
    count: 8,
    facingDeg: 0,
    anchor: { x: 0, y: 0, z: 0 },
    layout: {
      kind: "lattice",
      rows: 2,
      columns: 2,
      layers: 2,
      spacing: { x: 1, y: 2, z: 3 },
    },
  });
}
