import type { AutoMovieHumanHairStyle } from "@automovie/interface";

import type { IHumanHairFlow } from "./IHumanHairFlow";

/**
 * Launch of each cut's draped guides.
 *
 * Source: `sample_groom_params` in CharBaby's
 * src/charbaby/hair/procedural_corpus.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors). Each value is the midpoint of the author's uniform
 * range. `short` takes the `short_side_sweep` family, a part 0.22 to 0.42 of
 * the half breadth to the side and a sweep of 0.60 to 0.95. `bob` takes
 * `straight_bob`, whose sweep is the default 0.35 to 0.85, with the part on
 * the midline the contract fixes. `crop` has no part, so its hair leaves the
 * crown's whorl alone.
 */
export const HUMAN_HAIR_FLOWS: Readonly<Record<AutoMovieHumanHairStyle, IHumanHairFlow>> = Object.freeze(
  {
    crop: Object.freeze({ part: null, sweep: 0 }),
    short: Object.freeze({ part: (0.22 + 0.42) / 2, sweep: (0.6 + 0.95) / 2 }),
    bob: Object.freeze({ part: 0, sweep: (0.35 + 0.85) / 2 }),
  },
);
