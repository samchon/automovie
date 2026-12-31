import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { FOOT, INCH } = AutoMovieArchetypeUnits;
const CELL_FRONT_GRILLE = { type: "web" as const, title: "Kansas DOC Detention Facilities Standards / Minnesota Rule 2900.0600", address: "https://www.revisor.mn.gov/rules/2900.0600/" as const };

const CELL_FRONT_COLORS = { bars: "#5d6166" } as const;
const CELL_FRONT_UNITS: Readonly<Record<"width" | "height" | "diameter" | "spacing" | "brace" | "flat" | "flatWidth" | "mass", AutoMovieModelUnit>> = {
  width: "m", height: "m", diameter: "m", spacing: "m", brace: "m", flat: "m", flatWidth: "m", mass: "kg",
};
const CELL_FRONT_BANDS: Readonly<Partial<Record<keyof typeof CELL_FRONT_UNITS, IAutoMovieModelValue>>> = {
  height: AutoMovieArchetypeDraw.value("m", 8 * FOOT, CELL_FRONT_GRILLE),
  diameter: AutoMovieArchetypeDraw.value("m", (7 / 8) * INCH, CELL_FRONT_GRILLE),
  spacing: AutoMovieArchetypeDraw.value("m", 4 * INCH, CELL_FRONT_GRILLE),
  brace: AutoMovieArchetypeDraw.value("m", 12 * INCH, CELL_FRONT_GRILLE),
  flat: AutoMovieArchetypeDraw.value("m", (3 / 16) * INCH, { ...CELL_FRONT_GRILLE, reads: 'grillage bars with "lateral bar supports 3/16 inch thick"' }),
};
const CELL_FRONT_REFERENCE = { width: 2 * FOOT + 4 * INCH, flatWidth: 0.05, mass: 7.5 } as const;

export const CELL_FRONT_CONSTANTS = { CELL_FRONT_COLORS, CELL_FRONT_UNITS, CELL_FRONT_BANDS, CELL_FRONT_REFERENCE };
