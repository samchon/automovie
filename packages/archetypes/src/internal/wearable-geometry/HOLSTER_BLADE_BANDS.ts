import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { HOLSTER_BLADE_FIT } from "./HOLSTER_BLADE_FIT";

/** The length of a scabbard for a blade whose source gives a range. */
export const HOLSTER_BLADE_BANDS: Readonly<
  Record<"sabre" | "katana", Readonly<Record<"length", IAutoMovieModelBand>>>
> = {
  sabre: {
    length: AutoMovieArchetypeBand.metres(
      32.5 * AutoMovieArchetypeUnits.INCH + HOLSTER_BLADE_FIT.length,
      33 * AutoMovieArchetypeUnits.INCH + HOLSTER_BLADE_FIT.length,
      {
        type: "web",
        title: "Wikipedia, Pattern 1796 light cavalry sabre",
        address: "https://en.wikipedia.org/wiki/Pattern_1796_light_cavalry_sabre",
        reads: "a blade of 32.5 to 33 in, and the fit of its scabbard",
      },
    ),
  },
  katana: {
    length: AutoMovieArchetypeBand.metres(
      0.6 + HOLSTER_BLADE_FIT.length,
      0.8 + HOLSTER_BLADE_FIT.length,
      {
        type: "web",
        title: "Wikipedia, Katana",
        address: "https://en.wikipedia.org/wiki/Katana",
        reads: "a blade of approx. 60 to 80 cm, and the fit of its scabbard",
      },
    ),
  },
};
