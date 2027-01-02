import type { AutoMovieModelUnit } from "@automovie/interface";

const REFERENCE = {
  height: 0.85,
  baseDiameter: 0.24,
  baseHeight: 0.03,
  barrelDiameter: 0.12,
  spoutHeight: 0.58,
  spoutReach: 0.22,
  spoutDrop: 0.06,
  spoutDiameter: 0.045,
  pivotHeight: 0.82,
  fulcrumOffset: 0.04,
  leverLength: 0.5,
  leverDiameter: 0.022,
  gripLength: 0.14,
  gripDiameter: 0.032,
  leverStroke: 35,
  mass: 18,
} as const;

const UNITS: Readonly<Record<keyof typeof REFERENCE, AutoMovieModelUnit>> = {
  height: "m",
  baseDiameter: "m",
  baseHeight: "m",
  barrelDiameter: "m",
  spoutHeight: "m",
  spoutReach: "m",
  spoutDrop: "m",
  spoutDiameter: "m",
  pivotHeight: "m",
  fulcrumOffset: "m",
  leverLength: "m",
  leverDiameter: "m",
  gripLength: "m",
  gripDiameter: "m",
  leverStroke: "degrees",
  mass: "kg",
};

/** Default colours, reference dimensions and units of a manual hand water pump. */
export const HAND_PUMP_CONSTANTS = {
  colors: {
    body: "#2f4f3e",
    lever: "#2a3b32",
    grip: "#8c5c38",
  } as const,
  reference: REFERENCE,
  units: UNITS,
} as const;
