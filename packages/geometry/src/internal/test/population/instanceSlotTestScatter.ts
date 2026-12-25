import type { IAutoMoviePopulationMembers } from "@automovie/interface";
import { instanceSlotTestPlacement as placement } from "./instanceSlotTestPlacement";

/**
 * Preserve the original 64-slot radius-five scatter input at the supplied heading.
 */
export function instanceSlotTestScatter(
  facingDeg: number,
): IAutoMoviePopulationMembers {
  return placement({
    count: 64,
    facingDeg,
    anchor: { x: 3, y: 0, z: 4 },
    layout: { kind: "scatter", over: { radius: 5 } },
  });
}
