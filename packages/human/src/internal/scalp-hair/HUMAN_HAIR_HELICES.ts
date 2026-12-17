import type { AutoMovieHumanHairCurl } from "@automovie/interface";

import type { IHumanHairHelix } from "./IHumanHairHelix";

/**
 * Guide helix of each curl class a sourced groom realizes. Null is straight,
 * and a missing class has no source.
 *
 * Classes I to IV are defined by the diameter of the circle that a free hair
 * matches: above 10.8 cm, 5.7 to 10.8, 3.1 to 5.7 and 1.2 to 3.1 cm, with V to
 * VIII below 1.2 cm (Richena et al. 2025, doi:10.1111/ics.13057, supplement
 * figure S2, applying Loussouarn et al. 2007 and De la Mettrie et al. 2007).
 * A helix of radius r and reduced pitch c = pitch / 2 pi matches a circle of
 * diameter 2 (r^2 + c^2) / r.
 *
 * The helices are the author inputs of CharBaby's `sample_groom_params`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors). Each takes the midpoint of the family's uniform
 * ranges: `curl_amp` for the radius and `length_m` over `curl_turns` for the
 * pitch. The measured limits, not the family names, choose the class:
 * `wavy_shoulder` matches 6.6 cm, `curly_medium` 3.5 cm and
 * `coily_short_crown` 1.8 cm. The last family's square-wave kink is not a
 * helix and is left out. `straight_bob` admits zero amplitude, class I.
 *
 * No family there matches a circle below 1.2 cm. Classes V to VIII also need
 * a curl index and a wave count, so they stay without a helix.
 */
export const HUMAN_HAIR_HELICES: Readonly<Partial<Record<AutoMovieHumanHairCurl, IHumanHairHelix | null>>> =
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
  });
