import type { AutoMovieModelUnit } from "@automovie/interface";

type Dimension =
  | "pivot" | "length" | "postWidth" | "beamWidth" | "beamDepth"
  | "seatWidth" | "seatDepth" | "seatThickness"
  | "handleRise" | "handleInset" | "handleDiameter"
  | "gripOffset" | "gripLength" | "mass" | "beamMass";
type Colored = "post" | "beam" | "seat" | "handle";

const SEESAW_COLORS: Readonly<Record<Colored, string>> = {
  post: "#c1121f",
  beam: "#ffb703",
  seat: "#e04028",
  handle: "#333333",
};

const SEESAW_UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  pivot: "m", length: "m", postWidth: "m", beamWidth: "m", beamDepth: "m",
  seatWidth: "m", seatDepth: "m", seatThickness: "m", handleRise: "m",
  handleInset: "m", handleDiameter: "m", gripOffset: "m", gripLength: "m",
  mass: "kg", beamMass: "kg",
};

const SEESAW_REFERENCE = {
  pivot: 0.55,
  length: 3,
  mass: 68,
  beamMass: 32,
  beamWidth: 0.12,
  beamDepth: 0.08,
  postWidth: 0.2,
  seatWidth: 0.3,
  seatDepth: 0.3,
  seatThickness: 0.04,
  handleRise: 0.45,
  handleInset: 0.15,
  handleDiameter: 0.03,
  gripOffset: 0.12,
  gripLength: 0.1,
} as const satisfies Readonly<Record<Dimension, number>>;

export const SEESAW_CONSTANTS = {
  colors: SEESAW_COLORS,
  units: SEESAW_UNITS,
  reference: SEESAW_REFERENCE,
};
