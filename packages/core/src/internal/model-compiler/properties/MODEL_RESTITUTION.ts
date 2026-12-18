import type { IAutoMovieModelRestitution } from "@automovie/interface";

const JANKOWSKI: string =
  "Jankowski 2007, section 3, Tables 1 and 2 (https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-article-BWM4-0004-0022/c/httpwww_ptmts_org_pljankowski-4-07.pdf)";

/**
 * Measured restitution at 1 m/s from Robert Jankowski, Journal of Theoretical
 * and Applied Mechanics 45(4), 931-942 (2007). The source also reports other
 * speeds and ceramic specimens.
 */
export const MODEL_RESTITUTION: readonly IAutoMovieModelRestitution[] =
  Object.freeze([
    {
      material: "steel",
      against: "steel",
      speed: 1,
      range: [0.514, 0.6239],
      specimen:
        "18G2A steel balls of 21, 50 and 83 mm diameter against a massive plate of the same material",
      source: JANKOWSKI,
    },
    {
      material: "concrete",
      against: "concrete",
      speed: 1,
      range: [0.5858, 0.5981],
      specimen:
        "C30/37 concrete balls of 103, 114 and 128 mm diameter against a massive plate of the same material",
      source: JANKOWSKI,
    },
    {
      material: "wood",
      against: "wood",
      speed: 1,
      range: [0.5334, 0.5797],
      specimen:
        "Pinewood balls of 55, 71 and 118 mm diameter against a massive plate of the same material",
      source: JANKOWSKI,
    },
  ]);
