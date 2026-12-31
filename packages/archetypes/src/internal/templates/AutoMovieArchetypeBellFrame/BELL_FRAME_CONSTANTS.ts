import type { AutoMovieModelUnit } from "@automovie/interface";

const BELL_FRAME_FORM = {
  drop: 0.45, yoke: 0.2, crown: 0.37, waist: 0.62, flareHeight: 0.4,
  lip: 1.03, lipHeight: 0.05, ball: 0.12, rod: 0.03, iron: 0.05, hanger: 0.3,
} as const;
const BELL_FRAME_COLORS = {
  plinth: "#8a8170", timber: "#674d3a", canopy: "#4a4338", bell: "#7c6546", lip: "#4f4636", iron: "#3a3733",
} as const;
const BELL_FRAME_UNITS: Readonly<Record<
  | "width" | "depth" | "height" | "postWidth" | "roofRise" | "plinthHeight" | "stepDepth"
  | "bellDiameter" | "bellHeight" | "bellWall" | "bellTravel" | "clapperLength" | "clapperTravel"
  | "eaves" | "clapperDrop" | "mass",
  AutoMovieModelUnit
>> = {
  width: "m", depth: "m", height: "m", postWidth: "m", roofRise: "m", plinthHeight: "m", stepDepth: "m",
  bellDiameter: "m", bellHeight: "m", bellWall: "m", bellTravel: "degrees", clapperLength: "m", clapperTravel: "degrees",
  eaves: "m", clapperDrop: "m", mass: "kg",
};
const BELL_FRAME_REFERENCE = {
  width: 1.55, depth: 1.3, height: 2.75, postWidth: 0.14, roofRise: 0.4, plinthHeight: 0.22, stepDepth: 0.38,
  bellDiameter: 0.81, bellHeight: 0.65, bellWall: 0.02, bellTravel: 40, clapperLength: 0.714, clapperTravel: 28, mass: 155,
} as const;

export const BELL_FRAME_CONSTANTS = { BELL_FRAME_FORM, BELL_FRAME_COLORS, BELL_FRAME_UNITS, BELL_FRAME_REFERENCE };
