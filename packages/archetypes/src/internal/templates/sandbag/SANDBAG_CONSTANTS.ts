import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const SANDBAG_UNITS: Readonly<Record<"edge" | "height" | "length" | "mass" | "sag" | "width", AutoMovieModelUnit>> = {
  edge: "m", height: "m", length: "m", mass: "kg", sag: "m", width: "m",
};
const SANDBAG_BANDS: Readonly<Partial<Record<keyof typeof SANDBAG_UNITS, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", AutoMovieArchetypeUnits.FOOT, {
    type: "web",
    title: "USACE Northwestern Division, Sandbagging Techniques (2004)",
    address: "https://extension.usu.edu/post-wildfire/files/USACE-Sandbag-Pamphlet.pdf",
    reads: "bags about 14 x 24 in filled half to two-thirds; laid, one bag long is about 1 ft, three wide about 2-1/2 ft, three high about 1 ft",
  }),
};
const SANDBAG_REFERENCE = { mass: 18 } as const;

export const SANDBAG_CONSTANTS = { SANDBAG_UNITS, SANDBAG_BANDS, SANDBAG_REFERENCE };
