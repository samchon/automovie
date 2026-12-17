import type { IHumanHairFlow } from "./IHumanHairFlow";

/**
 * Launch and lengths of the cuts combed to a length.
 *
 * Source: `sample_groom_params` in CharBaby's
 * src/charbaby/hair/procedural_corpus.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors). Each value is the midpoint of the author's uniform
 * range. `short` takes the `short_side_sweep` family: a part 0.22 to 0.42 of
 * the half breadth to the side, a sweep of 0.60 to 0.95, the top 1.15 to 1.45
 * and the back 0.55 to 0.80 times the sides. `buzz` takes `cropped_buzz_fade`,
 * whose hair of 12 to 30 mm stands up by 0.65 to 0.95 under a loft of 6 to
 * 14 mm. `crop` is an even cut longer than that family reaches: no part, the
 * default loft of 16 to 32 mm and no spikes, so its hair leaves the crown's
 * whorl and falls.
 */
export const HUMAN_HAIR_FLOWS: Readonly<Record<"buzz" | "crop" | "short", IHumanHairFlow>> = Object.freeze(
  {
    buzz: Object.freeze({
      part: null,
      sweep: 0,
      spike: (0.65 + 0.95) / 2,
      loft: (0.006 + 0.014) / 2,
      top: 1,
      back: 1,
    }),
    crop: Object.freeze({
      part: null,
      sweep: 0,
      spike: 0,
      loft: (0.016 + 0.032) / 2,
      top: 1,
      back: 1,
    }),
    short: Object.freeze({
      part: (0.22 + 0.42) / 2,
      sweep: (0.6 + 0.95) / 2,
      spike: 0,
      loft: (0.016 + 0.032) / 2,
      top: (1.15 + 1.45) / 2,
      back: (0.55 + 0.8) / 2,
    }),
  },
);
