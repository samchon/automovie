import type { IAutoMovieInstanceSetPlacement } from "@automovie/interface";

/**
 * Preserve the original six-member, quarter-turned grid placement input.
 */
export function instanceSlotTestPlacement(
  overrides: Partial<IAutoMovieInstanceSetPlacement> = {},
): IAutoMovieInstanceSetPlacement {
  return {
    id: "trees",
    count: 6,
    model: "tree",
    layout: { kind: "grid", rows: 2, columns: 3, spacing: { x: 2, z: 3 } },
    route: null,
    anchor: { x: 10, y: 1, z: -5 },
    facingDeg: 90,
    seed: 7,
    variation: { scale: { min: 1, max: 1 }, palette: ["#336633"], traits: [] },
    prototypes: [{ id: "default", model: "tree", weight: 1 }],
    ...overrides,
  };
}
