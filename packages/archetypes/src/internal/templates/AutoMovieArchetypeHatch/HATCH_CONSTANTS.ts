import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH } = AutoMovieArchetypeUnits;

const HATCH_BUILD = { width: 36 * INCH, length: 30 * INCH, curb: 12 * INCH, wall: 2.25 * INCH, cover: 1 * INCH, swing: 70 } as const;
const HATCH_COLOR = "#8c3b22";
const HATCH_UNITS: Readonly<Record<"mass", AutoMovieModelUnit>> = { mass: "kg" };
const HATCH_BANDS: Readonly<Partial<Record<"mass", IAutoMovieModelValue>>> = {
  mass: AutoMovieArchetypeDraw.value("kg", 66.5, { type: "web" as const, title: "Bilco Type S roof hatch specification", address: "https://www.bilco.com/" as const }),
};

export const HATCH_CONSTANTS = { HATCH_BUILD, HATCH_COLOR, HATCH_UNITS, HATCH_BANDS };
