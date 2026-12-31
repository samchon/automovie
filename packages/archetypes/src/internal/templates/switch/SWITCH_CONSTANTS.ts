import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const ADA_REACH = {
  type: "web",
  title: "2010 ADA Standards 309.3 and 308.2.1, operable parts within a forward reach range 15 in (380 mm) minimum and 48 in (1220 mm) maximum above the floor",
  address: "https://www.access-board.gov/ada/chapter/ch03/",
} as const;

const SWITCH_UNITS: Readonly<
  Record<"height" | "size" | "width" | "travel" | "tilt" | "faceDepth" | "plateDepth" | "margin" | "mass" | "tiltDip", AutoMovieModelUnit>
> = {
  height: "m", size: "m", width: "m", travel: "m", tilt: "degrees", faceDepth: "m", plateDepth: "m", margin: "m", mass: "kg", tiltDip: "m",
};
const SWITCH_BANDS: Readonly<Record<"rocker" | "button", Readonly<Partial<Record<keyof typeof SWITCH_UNITS, IAutoMovieModelBand>>>>> = {
  rocker: { height: AutoMovieArchetypeDraw.band("m", 0.38, 1.22, ADA_REACH) },
  button: {
    height: AutoMovieArchetypeDraw.band("m", 0.38, 1.22, {
      type: "several",
      sources: [{ type: "web", title: "2010 ADA Standards 407.2.1.1", address: "https://www.access-board.gov/ada/chapter/ch04/", reads: "call buttons within the reach ranges of 308" }, ADA_REACH],
    }),
  },
};
const SWITCH_REFERENCE = {
  rocker: { size: 0.105, width: 0.04, tilt: 4, faceDepth: 0.006, plateDepth: 0.004, margin: 0.015, mass: 0.075 },
  button: { size: 0.025, width: 0.025, travel: 0.002, faceDepth: 0.006, plateDepth: 0.004, margin: 0.015, mass: 0.075 },
} as const;

export const SWITCH_CONSTANTS = { SWITCH_UNITS, SWITCH_BANDS, SWITCH_REFERENCE };
