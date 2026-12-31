import type { AutoMovieModelUnit, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH, POUND } = AutoMovieArchetypeUnits;

const BOLLARD_UNITS: Readonly<Record<"diameter" | "height" | "mass", AutoMovieModelUnit>> = { diameter: "m", height: "m", mass: "kg" };
const BOLLARD_COLORS = { shaft: "#e2b714" } as const;
const BOLLARD_MODELS = {
  "R-1007-04": { figures: { diameter: 4.5 * INCH, mass: 76 * POUND } },
  "R-1007-06": { figures: { diameter: 6.625 * INCH, mass: 133 * POUND } },
  "R-1007-08": { figures: { diameter: 8.625 * INCH, mass: 200 * POUND } },
  "R-1007-10": { figures: { diameter: 10.75 * INCH, mass: 284 * POUND } },
} as const;
const BOLLARD_BANDS: Readonly<Partial<Record<keyof typeof BOLLARD_UNITS, IAutoMovieModelValue>>> = {
  height: AutoMovieArchetypeDraw.value("m", 36 * INCH, {
    type: "web" as const,
    title: "Reliance Foundry R-1007 bollard drawing",
    address: "https://www.reliance-foundry.com/wp-content/uploads/r-1007-xx-bollard-product-drawing.pdf" as const,
  }),
};

export const BOLLARD_CONSTANTS = { BOLLARD_UNITS, BOLLARD_COLORS, BOLLARD_MODELS, BOLLARD_BANDS };
