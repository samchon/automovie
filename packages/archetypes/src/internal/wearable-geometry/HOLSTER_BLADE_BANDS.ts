import type { IAutoMovieModelBand, IAutoMovieModelDeclaration } from "@automovie/interface";

import { sum } from "../authored-measures/sum";
import { HOLSTER_BLADE_FIT } from "./HOLSTER_BLADE_FIT";

/** The length of a scabbard for a blade whose source gives a range. */
export const HOLSTER_BLADE_BANDS: Readonly<
  Record<"sabre" | "katana", Readonly<Record<"length", IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>>
> = {
  sabre: {
    length: {
      unit: "m",
      minimum: sum<never>(0.8255, HOLSTER_BLADE_FIT.length),
      maximum: sum<never>(0.8382, HOLSTER_BLADE_FIT.length),
      source: {
        type: "web",
        title: "Wikipedia, Pattern 1796 light cavalry sabre",
        address: "https://en.wikipedia.org/wiki/Pattern_1796_light_cavalry_sabre",
        reads: "a blade of 32.5 to 33 in, and the fit of its scabbard",
      },
    },
  },
  katana: {
    length: {
      unit: "m",
      minimum: sum<never>(0.6, HOLSTER_BLADE_FIT.length),
      maximum: sum<never>(0.8, HOLSTER_BLADE_FIT.length),
      source: {
        type: "web",
        title: "Wikipedia, Katana",
        address: "https://en.wikipedia.org/wiki/Katana",
        reads: "a blade of approx. 60 to 80 cm, and the fit of its scabbard",
      },
    },
  },
};
