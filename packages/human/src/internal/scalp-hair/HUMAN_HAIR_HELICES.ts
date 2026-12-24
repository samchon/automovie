import type { AutoMovieHumanHairCurl } from "@automovie/interface";

import type { IHumanHairHelix } from "./IHumanHairHelix";
import { coilHumanHair } from "./coilHumanHair";

/**
 * Guide helix of each curl class. Null is straight.
 *
 * Classes I to IV are defined by the diameter of the circle that a free hair
 * matches: above 10.8 cm, 5.7 to 10.8, 3.1 to 5.7 and 1.2 to 3.1 cm, with V to
 * VIII below 1.2 cm. A helix of radius r and reduced pitch c = pitch / 2 pi
 * matches a circle of diameter 2 (r^2 + c^2) / r.
 *
 * Each of II to IV takes the midpoint of a procedural family's uniform ranges:
 * the amplitude for the radius and the length over the turns for the pitch. The
 * measured limits, not the family names, choose the class: `wavy_shoulder`
 * matches 6.6 cm, `curly_medium` 3.5 cm and `coily_short_crown` 1.8 cm. The last
 * family's square-wave kink is not a helix and is left out. `straight_bob`
 * admits zero amplitude, class I.
 *
 * V to VIII follow from two measures, the circle and the waves on 5 cm of hair.
 * See `coilHumanHair`. V and VI do not fit a circle of 0.98 cm, and VII and VIII
 * do. V has at most three waves, VI at least four, VII at most five and VIII at
 * least six. The circle of V and VI is the middle between 0.98 and 1.2 cm.
 * ESTIMATE: the circles of VII and VIII, for which no measure was found, and the
 * waves of each class within its limits.
 *
 * @reference Richena et al. 2025, doi:10.1111/ics.13057, supplement figure S2:
 *   the diameters of classes I to V.
 * @reference charbaby src/charbaby/hair/procedural_corpus.py at 047e164d (MIT,
 *   Copyright (c) 2026 charbaby contributors), `sample_groom_params`: the ranges
 *   of `curl_amp`, `length_m` and `curl_turns` of II to IV.
 * @reference Mkentane et al. 2017, PLoS ONE 12(6):e0172834, methods: the circle
 *   of 0.98 cm and the waves of V to VIII.
 */
export const HUMAN_HAIR_HELICES: Readonly<Record<AutoMovieHumanHairCurl, IHumanHairHelix | null>> =
  Object.freeze({
    I: null,
    II: Object.freeze({
      radius: (0.008 + 0.016) / 2,
      pitch: (0.16 + 0.25) / (1.5 + 2.6),
    }),
    III: Object.freeze({
      radius: (0.009 + 0.014) / 2,
      pitch: (0.14 + 0.23) / (2.8 + 4.2),
    }),
    IV: Object.freeze({
      radius: (0.006 + 0.011) / 2,
      pitch: (0.05 + 0.11) / (4.5 + 6.8),
    }),
    V: Object.freeze(coilHumanHair(0.0109, 2)),
    VI: Object.freeze(coilHumanHair(0.0109, 4)),
    VII: Object.freeze(coilHumanHair(0.007, 3)),
    VIII: Object.freeze(coilHumanHair(0.004, 6)),
  });
