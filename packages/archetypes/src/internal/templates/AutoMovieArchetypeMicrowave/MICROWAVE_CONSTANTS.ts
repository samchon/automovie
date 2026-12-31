import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const APPLIANCE = { type: "web" as const, title: "Countertop microwave specification range", address: "https://www.geappliances.com/" as const };

const MICROWAVE_UNITS: Readonly<
  Record<
    "width" | "height" | "depth" | "cavityWidth" | "cavityHeight" | "cavityDepth" | "mass",
    AutoMovieModelUnit
  >
> = {
  width: "m", height: "m", depth: "m",
  cavityWidth: "m", cavityHeight: "m", cavityDepth: "m", mass: "kg",
};
const MICROWAVE_BUILD = {
  floor: 0.04,
  side: 0.03,
  door: 0.035,
  gap: 0.004,
  swing: 100,
  handle: { inset: 0.025, length: 0.18, radius: 0.01, stand: 0.04 },
  keys: { rows: 4, cols: 3, size: 0.022, pitch: 0.03, depth: 0.004, travel: 0.002 },
} as const;
const MICROWAVE_COLORS = {
  body: "#3d4045",
  door: "#1f2226",
  handle: "#c9ccd1",
  key: "#d0d3d8",
} as const;
const MICROWAVE_BANDS: Readonly<Record<keyof typeof MICROWAVE_UNITS, IAutoMovieModelBand>> = {
  width: AutoMovieArchetypeDraw.band("m", 0.45, 0.6, APPLIANCE),
  height: AutoMovieArchetypeDraw.band("m", 0.26, 0.36, APPLIANCE),
  depth: AutoMovieArchetypeDraw.band("m", 0.33, 0.48, APPLIANCE),
  cavityWidth: AutoMovieArchetypeDraw.band("m", 0.28, 0.4, APPLIANCE),
  cavityHeight: AutoMovieArchetypeDraw.band("m", 0.17, 0.25, APPLIANCE),
  cavityDepth: AutoMovieArchetypeDraw.band("m", 0.26, 0.39, APPLIANCE),
  mass: AutoMovieArchetypeDraw.band("kg", 10, 20, APPLIANCE),
};

export const MICROWAVE_CONSTANTS = { MICROWAVE_UNITS, MICROWAVE_BUILD, MICROWAVE_COLORS, MICROWAVE_BANDS };
