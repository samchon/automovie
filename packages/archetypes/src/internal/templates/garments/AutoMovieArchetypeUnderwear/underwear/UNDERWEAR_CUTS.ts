import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";

/**
 * The cuts a caller may name.
 *
 * `block` has the defaults of the cited options. Its waist to the underarm is
 * shortened by 2 % for `armholeDepth` and half of 5 % for `bicepsEase`.
 *
 * `close` is an authored sports cut for a moderate knit, one that extends by 26 to 50 %. Its top and
 * both lower garments are 3 % narrower than the body, and so is the way between the legs, as in a
 * leotard. The strain round the body grows about fourfold at the lowest point of an armhole and at
 * the corner of a leg, so a much narrower cut goes beyond the knit there. Its armhole keeps the 2 %
 * for `armholeDepth`. No sleeve goes through it, so there is no `bicepsEase`.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): `block`, for a top from
 *   Bibi on Brian, for briefs from Umbra and for boxer briefs from Bruce
 * @reference [Reduction in Width for Stretch Blocks](https://dresspatternmaking.com/blog/reduction-in-width-for-stretch-blocks):
 *   the reduction of `close` by the stretch of the knit
 */
export const UNDERWEAR_CUTS: Readonly<Record<"block" | "close", AutoMovieArchetypeUnderwear.ICuts>> = {
  block: {
    bra: {
      chest: 1.02,
      waist: 1.05,
      leastWaist: 0.95,
      shoulder: 1,
      underarm: 1 - 0.02 - 0.05 / 2,
      taper: "block",
      bandHeight: 0.1,
      bandLength: 1 - 0.15,
      strapFrom: 0.15 * (1 - 0.4),
      strapWidth: 0.4,
      neckFront: 0.25,
      neckBack: 0.06,
    },
    briefs: {
      width: 1 / 1.15,
      height: 1 / 1.05,
      rise: 0.75,
      gusset: 0.12,
      frontExposure: 0.7,
      backExposure: 0.15,
    },
    boxerBriefs: {
      hips: 1 / 1.15,
      leg: 1 / 1.4,
      height: "thigh",
      flare: 0.05,
      rise: 0.1,
      gusset: 0.0666,
    },
  },
  close: {
    bra: {
      chest: 0.97,
      waist: 0.97,
      leastWaist: 0.5,
      shoulder: 0.97,
      underarm: 1 - 0.02,
      taper: 0.3,
      bandHeight: 0.15,
      bandLength: 0.95,
      strapFrom: 0.15 * (1 - 0.4),
      strapWidth: 0.4,
      neckFront: 0.25,
      neckBack: 0.06,
    },
    briefs: {
      width: 0.97,
      height: 0.97,
      rise: 0.75,
      gusset: 0.0666,
      frontExposure: 0.7,
      backExposure: 0.15,
    },
    boxerBriefs: {
      hips: 0.97,
      leg: 0.97,
      height: 0.97,
      flare: 0,
      rise: 0.1,
      gusset: 0.0666,
    },
  },
};
