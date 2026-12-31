import type { AutoMovieModelUnit, IAutoMovieModelOption, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const SIGN_POST_UNITS: Readonly<Record<"blankThickness" | "diameter" | "head" | "height" | "mass", AutoMovieModelUnit>> = {
  blankThickness: "m", diameter: "m", head: "m", height: "m", mass: "kg",
};
const SIGN_POST_MODELS = {
  "STOP 30 in": { figures: { head: 30 * AutoMovieArchetypeUnits.INCH } },
  "STOP 36 in": { figures: { head: 36 * AutoMovieArchetypeUnits.INCH } },
} as const satisfies Readonly<Record<string, IAutoMovieModelOption<keyof typeof SIGN_POST_UNITS>>>;
const SIGN_POST_BANDS: Readonly<Partial<Record<keyof typeof SIGN_POST_UNITS, IAutoMovieModelValue>>> = {
  height: AutoMovieArchetypeDraw.value("m", 7 * AutoMovieArchetypeUnits.FOOT, {
    type: "several",
    sources: [
      { type: "web", title: "2009 MUTCD 2A.18", address: "https://mutcd.fhwa.dot.gov/htm/2009/part2/part2a.htm", reads: "the sign's bottom 7 ft above the ground in business, commercial or residential areas" },
      { type: "web", title: "2009 MUTCD Table 2B-1", address: "https://mutcd.fhwa.dot.gov/htm/2009/part2/part2b.htm", reads: "STOP R1-1 30 x 30 in on single-lane and 36 x 36 in on multi-lane conventional roads" },
    ],
  }),
  diameter: AutoMovieArchetypeDraw.value("m", 2 * AutoMovieArchetypeUnits.INCH, {
    type: "web",
    title: "Atkore Telespar Qwik Punch square sign post",
    address: "https://dam.atkore.com/api/public/content/ATCM-SSTelespar-Qwik-Punch-ATC-L-1609-1-1-22-WEB",
    reads: "2 x 2 in outside, 14 gauge",
  }),
};
const SIGN_POST_REFERENCE = { blankThickness: 0.003, mass: 12 } as const;

export const SIGN_POST_CONSTANTS = { SIGN_POST_UNITS, SIGN_POST_MODELS, SIGN_POST_BANDS, SIGN_POST_REFERENCE };
