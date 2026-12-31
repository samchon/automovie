import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const BATH_SOURCE = { type: "web" as const, title: "Kohler K-837 Bellwether 60 x 30-1/4 in alcove bath", address: "https://resources.kohler.com/webassets/kpna/catalog/pdf/en/K-837_spec_US-CA_Kohler_en.pdf" as const };

const BATHTUB_COLORS = { body: "#eef0ee" } as const;
const BATHTUB_UNITS: Readonly<Record<"length" | "mass" | "rim" | "waterDepth" | "wellDepth" | "wellLength" | "wellWidth" | "width", AutoMovieModelUnit>> = {
  length: "m", width: "m", rim: "m", wellLength: "m", wellWidth: "m", wellDepth: "m", waterDepth: "m", mass: "kg",
};
const BATHTUB_BANDS: Readonly<Partial<Record<keyof typeof BATHTUB_UNITS, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  rim: AutoMovieArchetypeDraw.value("m", 14 * AutoMovieArchetypeUnits.INCH, BATH_SOURCE),
  length: AutoMovieArchetypeDraw.value("m", 60 * AutoMovieArchetypeUnits.INCH, BATH_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 30.25 * AutoMovieArchetypeUnits.INCH, BATH_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 140.6, BATH_SOURCE),
  wellLength: AutoMovieArchetypeDraw.value("m", 1.238, BATH_SOURCE),
  wellWidth: AutoMovieArchetypeDraw.value("m", 0.491, BATH_SOURCE),
  waterDepth: AutoMovieArchetypeDraw.value("m", 0.229, BATH_SOURCE),
};
const BATHTUB_REFERENCE = { wellDepth: 0.28 } as const;

export const BATHTUB_CONSTANTS = { BATHTUB_COLORS, BATHTUB_UNITS, BATHTUB_BANDS, BATHTUB_REFERENCE };
