import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { FOOT, INCH } = AutoMovieArchetypeUnits;
const WAVE = { type: "web" as const, title: "Wave pole specification", address: "https://www.sternberglighting.com/" as const };
const STERNBERG = { type: "web" as const, title: "Sternberg post-top luminaire specification", address: "https://www.sternberglighting.com/" as const };

const LAMP_POST_UNITS: Readonly<
  Record<"base" | "baseHeight" | "diameter" | "head" | "headHeight" | "height" | "mass" | "top", AutoMovieModelUnit>
> = {
  base: "m", baseHeight: "m", diameter: "m", head: "m", headHeight: "m", height: "m", mass: "kg", top: "m",
};
const LAMP_POST_COLORS = { post: "#2f3236", luminaire: "#f4f1e0" } as const;
const LAMP_POST_BANDS: Readonly<Partial<Record<keyof typeof LAMP_POST_UNITS, IAutoMovieModelValue>>> = {
  height: AutoMovieArchetypeDraw.value("m", 12 * FOOT, WAVE),
  diameter: AutoMovieArchetypeDraw.value("m", 3 * INCH, { ...WAVE, reads: "the butt" }),
  top: AutoMovieArchetypeDraw.value("m", 2.95 * INCH, { ...WAVE, reads: "the top" }),
  baseHeight: AutoMovieArchetypeDraw.value("m", (11 + 7 / 8) * INCH, WAVE),
  base: AutoMovieArchetypeDraw.value("m", (9 + 1 / 4) * INCH, WAVE),
  head: AutoMovieArchetypeDraw.value("m", 21 * INCH, STERNBERG),
  headHeight: AutoMovieArchetypeDraw.value("m", 40 * INCH, STERNBERG),
};
const LAMP_POST_REFERENCE = { mass: 85 } as const;

export const LAMP_POST_CONSTANTS = { LAMP_POST_UNITS, LAMP_POST_COLORS, LAMP_POST_BANDS, LAMP_POST_REFERENCE };
