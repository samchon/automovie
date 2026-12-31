import type { AutoMovieModelUnit } from "@automovie/interface";

type Dimension =
  | "pivot" | "clearance" | "seatWidth" | "seatDepth" | "thickness"
  | "chainDiameter" | "grip" | "gripLength" | "sideAllowance"
  | "postDiameter" | "beamDiameter" | "mass" | "seatMass";
type Colored = "frame" | "seat" | "chain";

const SWING_COLORS: Readonly<Record<Colored, string>> = {
  frame: "#2d6a4f",
  seat: "#222222",
  chain: "#9a9a9a",
};

const SWING_UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  pivot: "m", clearance: "m", seatWidth: "m", seatDepth: "m", thickness: "m",
  chainDiameter: "m", grip: "m", gripLength: "m", sideAllowance: "m",
  postDiameter: "m", beamDiameter: "m", mass: "kg", seatMass: "kg",
};

const SWING_REFERENCE = {
  pivot: 2.4,
  clearance: 0.4,
  seatWidth: 0.45,
  seatDepth: 0.17,
  grip: 0.6,
  sideAllowance: 0.3,
  postDiameter: 0.08,
  beamDiameter: 0.1,
  seatMass: 4,
  mass: 104,
  thickness: 0.03,
  chainDiameter: 0.02,
  gripLength: 0.2,
} as const satisfies Readonly<Record<Dimension, number>>;

export const SWING_CONSTANTS = {
  colors: SWING_COLORS,
  units: SWING_UNITS,
  reference: SWING_REFERENCE,
};
