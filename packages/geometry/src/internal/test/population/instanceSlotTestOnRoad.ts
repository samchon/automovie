import type { IAutoMoviePopulationMembers } from "@automovie/interface";
import { INSTANCE_SLOT_TEST_ROAD } from "./INSTANCE_SLOT_TEST_ROAD";
import { instanceSlotTestPlacement } from "./instanceSlotTestPlacement";

/**
 * Preserve the existing four-member route placement and caller overrides.
 */
export function instanceSlotTestOnRoad(
  overrides: Partial<IAutoMoviePopulationMembers> = {},
): IAutoMoviePopulationMembers {
  return instanceSlotTestPlacement({
    count: 4,
    layout: { kind: "path", along: { route: "road" } },
    routes: [INSTANCE_SLOT_TEST_ROAD],
    anchor: { x: 0, y: 2, z: 0 },
    ...overrides,
  });
}
