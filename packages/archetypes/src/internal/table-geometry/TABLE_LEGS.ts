import type { ITableLeg } from "./ITableLeg";

/** Signed corner order for a four-leg table. */
export const TABLE_LEGS: readonly ITableLeg[] = [
  { type: "leg", part: "leg-front-left", x: 1, z: 1 },
  { type: "leg", part: "leg-front-right", x: -1, z: 1 },
  { type: "leg", part: "leg-back-left", x: 1, z: -1 },
  { type: "leg", part: "leg-back-right", x: -1, z: -1 },
];
