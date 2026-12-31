import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH } = AutoMovieArchetypeUnits;
const COUNTER = { type: "web" as const, title: "Standard kitchen counter height", address: "https://www.nkba.org/" as const };
const UNDERTONE = { type: "web" as const, title: "Kohler Undertone K-3325 sink", address: "https://resources.kohler.com/" as const };
const TAP_ADA = { type: "web" as const, title: "2010 ADA Standards 309.4", address: "https://www.access-board.gov/ada/" as const };

const KITCHEN_SINK_UNITS: Readonly<
  Record<
    | "width" | "depth" | "rim" | "bowlWidth" | "bowlDepth" | "basinDepth"
    | "worktop" | "panel" | "knee" | "floorThickness"
    | "tapHeight" | "spoutLength" | "spoutDrop" | "spoutDiameter" | "bodyDiameter"
    | "handleLength" | "handleDiameter" | "handleLift" | "handleTurn" | "streamRate" | "mass",
    AutoMovieModelUnit
  >
> = {
  width: "m", depth: "m", rim: "m", bowlWidth: "m", bowlDepth: "m", basinDepth: "m",
  worktop: "m", panel: "m", knee: "m", floorThickness: "m",
  tapHeight: "m", spoutLength: "m", spoutDrop: "m", spoutDiameter: "m", bodyDiameter: "m",
  handleLength: "m", handleDiameter: "m", handleLift: "degrees", handleTurn: "degrees",
  streamRate: "m3/s", mass: "kg",
};
const KITCHEN_SINK_COLORS = {
  worktop: "#b8b1a4",
  bowl: "#c3c6c9",
  cabinet: "#e6e2d8",
  fittings: "#c9ccd1",
  lever: "#b9bcc0",
} as const;
const KITCHEN_SINK_BANDS: Readonly<Partial<Record<keyof typeof KITCHEN_SINK_UNITS, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  rim: AutoMovieArchetypeDraw.value("m", 0.914, COUNTER),
  depth: AutoMovieArchetypeDraw.value("m", 0.635, COUNTER),
  width: AutoMovieArchetypeDraw.value("m", 0.686, UNDERTONE),
  bowlWidth: AutoMovieArchetypeDraw.value("m", 0.54, UNDERTONE),
  bowlDepth: AutoMovieArchetypeDraw.value("m", 0.4, UNDERTONE),
  basinDepth: AutoMovieArchetypeDraw.value("m", 0.241, UNDERTONE),
  spoutLength: AutoMovieArchetypeDraw.value("m", 4.5 * INCH, TAP_ADA),
};
const KITCHEN_SINK_REFERENCE = {
  worktop: 0.04,
  panel: 0.02,
  knee: 0.08,
  floorThickness: 0.004,
  tapHeight: 0.16,
  spoutLength: 0.12,
  spoutDrop: 0.02,
  spoutDiameter: 0.024,
  bodyDiameter: 0.048,
  handleLength: 0.09,
  handleDiameter: 0.014,
  handleLift: 25,
  handleTurn: 45,
  streamRate: 0.00012,
  mass: 45,
} as const;

export const KITCHEN_SINK_CONSTANTS = { KITCHEN_SINK_UNITS, KITCHEN_SINK_COLORS, KITCHEN_SINK_BANDS, KITCHEN_SINK_REFERENCE };
