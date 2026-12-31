import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const BAR_ADA = { type: "web" as const, title: "2010 ADA Standards", address: "https://www.access-board.gov/ada/" as const };
const BAR_FIG = { type: "web" as const, title: "FIG Apparatus Norms (March 2021), MAG 6 section 2.1", address: "https://www.gymnasticsontario.ca/download/523/fig-technical-documents-resources/49077/fig-apparatus-norms-en-march-2021.pdf" as const };

const HANDRAIL_BAR_FORMS = {
  high: { name: "high bar", held: "posts" as const },
  grab: { name: "grab bar", held: "wall" as const },
  rail: { name: "rail", held: "posts" as const },
} as const;
const HANDRAIL_BAR_COLORS = { bar: "#8a8d91", support: "#55595f" } as const;
const HANDRAIL_BAR_REFERENCE = {
  gap: 0.038, post: 0.05,
  high: { post: 0.05, mass: 60 }, grab: { gap: 0.038, mass: 2.5 }, rail: { post: 0.05, length: 2, mass: 15 },
} as const;
const HANDRAIL_BAR_UNITS: Readonly<Record<"height" | "diameter" | "length" | "post" | "gap" | "mass", AutoMovieModelUnit>> = {
  height: "m", diameter: "m", length: "m", post: "m", gap: "m", mass: "kg",
};
const HANDRAIL_BAR_WALLS = { grab: { rear: { length: 0.915 }, side: { length: 1.065 } } } as const;
const HANDRAIL_BAR_BANDS: Readonly<Record<"high" | "grab" | "rail", Readonly<Partial<Record<keyof typeof HANDRAIL_BAR_UNITS, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
  high: {
    height: AutoMovieArchetypeDraw.band("m", 2.8, 2.9, { ...BAR_FIG, reads: "upper edge 280 cm from the floor, adjustable to 290 cm" }),
    diameter: AutoMovieArchetypeDraw.value("m", 0.028, { ...BAR_FIG, reads: "diameter 2.8 cm" }),
    length: AutoMovieArchetypeDraw.value("m", 2.4, { ...BAR_FIG, reads: "240 cm between the attachments" }),
  },
  grab: {
    height: AutoMovieArchetypeDraw.band("m", 0.84, 0.915, { ...BAR_ADA, reads: "609.4, top of the gripping surface 33 to 36 in (840 to 915 mm) above the floor" }),
    diameter: AutoMovieArchetypeDraw.band("m", 0.032, 0.051, { ...BAR_ADA, reads: "609.2.1, circular section 1-1/4 to 2 in (32 to 51 mm)" }),
  },
  rail: {
    height: AutoMovieArchetypeDraw.band("m", 0.865, 0.965, { ...BAR_ADA, reads: "505.4, top of the gripping surface 34 to 38 in (865 to 965 mm) above the walking surface" }),
    diameter: AutoMovieArchetypeDraw.band("m", 0.032, 0.051, { ...BAR_ADA, reads: "505.7.1, circular section 1-1/4 to 2 in (32 to 51 mm)" }),
  },
};

export const HANDRAIL_BAR_CONSTANTS = { HANDRAIL_BAR_FORMS, HANDRAIL_BAR_COLORS, HANDRAIL_BAR_REFERENCE, HANDRAIL_BAR_UNITS, HANDRAIL_BAR_WALLS, HANDRAIL_BAR_BANDS };
