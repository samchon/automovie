import type { AutoMovieArchetypeWalker } from "../../../../templates/props/AutoMovieArchetypeWalker";

export const WALKER_ROLLATOR_REFERENCE = {
  height: 0.9,
  width: 0.6,
  depth: 0.68,
  diameter: 0.025,
  wheelDiameter: 0.2,
  wheelWidth: 0.035,
  seatHeight: 0.56,
  seatDepth: 0.22,
  gripLength: 0.13,
  brakeTravel: 10,
  seatFoldTravel: 80,
  mass: 7,
} as const satisfies Readonly<Record<AutoMovieArchetypeWalker.RollatorDimension, number>>;
