import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";

/**
 * The cuts a caller may name.
 *
 * `block` has the defaults of the cited options. Its waist to the underarm is
 * shortened by 2 % for `armholeDepth` and half of 5 % for `bicepsEase`.
 *
 * `close` is an authored sports cut. It is made for a knit that extends by 30 % round the
 * chest, 25 % round the hips and the thigh and 18 % along the cross seam. Its armhole keeps the
 * 2 % for `armholeDepth`. No sleeve goes through it, so there is no `bicepsEase`.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): `block`, for a top from
 *   Bibi on Brian, for briefs from Umbra and for boxer briefs from Bruce
 */
export const UNDERWEAR_CUTS: Readonly<Record<"block" | "close", Underwear.ICuts>> = {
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
      chest: 1 / 1.3,
      waist: 1 / 1.3,
      leastWaist: 0.5,
      shoulder: 1 / 1.3,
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
      width: 1 / 1.15,
      height: 1 / 1.05,
      rise: 0.75,
      gusset: 0.12,
      frontExposure: 0.7,
      backExposure: 0.15,
    },
    boxerBriefs: {
      hips: 1 / 1.25,
      leg: 1 / 1.25,
      height: 1 / 1.18,
      flare: 0,
      rise: 0.1,
      gusset: 0.0666,
    },
  },
};
