import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const RAMP_ADA = {
  type: "web",
  title: "2010 ADA Standards",
  address: "https://www.access-board.gov/ada/chapter/ch04/",
} as const;

const RAMP_BUILD = { landing: 1.525, extension: 0.305, posts: 1.8 } as const;
const RAMP_COLORS = { ramp: "#b9b4a8", rail: "#55595f" } as const;
const RAMP_UNITS: Readonly<
  Record<"run" | "length" | "slope" | "rise" | "width" | "railHeight" | "railDiameter" | "mass", AutoMovieModelUnit>
> = {
  run: "m", length: "m", slope: "", rise: "m", width: "m", railHeight: "m", railDiameter: "m", mass: "kg",
};
const RAMP_BANDS: Readonly<Record<"slope" | "rise", IAutoMovieModelBand>> = {
  slope: AutoMovieArchetypeDraw.band("", 1 / 20, 1 / 12, {
    ...RAMP_ADA,
    reads: "405.2, a ramp run no steeper than 1:12; a surface no steeper than 1:20 is a walk, not a ramp (106.5)",
  }),
  rise: AutoMovieArchetypeDraw.band("m", 0.15, 0.76, {
    ...RAMP_ADA,
    reads: "405.6, a run rises at most 30 in (760 mm); 405.8 requires handrails above 6 in (150 mm)",
  }),
};
const RAMP_REFERENCE = { width: 1, mass: 300 } as const;

export const RAMP_CONSTANTS = { RAMP_BUILD, RAMP_COLORS, RAMP_UNITS, RAMP_BANDS, RAMP_REFERENCE };
