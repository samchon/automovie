import type { IAutoMovieInstanceSetPlacement } from "@automovie/interface";
import { INSTANCE_SLOT_TEST_ROAD as road } from "./INSTANCE_SLOT_TEST_ROAD";
import { instanceSlotTestPlacement as placement } from "./instanceSlotTestPlacement";

/**
 * Preserve the existing four-member route placement and caller overrides.
 */
export function instanceSlotTestOnRoad(
  overrides: Partial<IAutoMovieInstanceSetPlacement> = {},
): IAutoMovieInstanceSetPlacement {
  return placement({
    count: 4,
    layout: { kind: "along-route", route: "road", lateralJitter: 0 },
    route: road,
    anchor: { x: 0, y: 2, z: 0 },
    ...overrides,
  });
}
