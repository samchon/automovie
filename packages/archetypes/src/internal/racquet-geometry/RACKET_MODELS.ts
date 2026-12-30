import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/**
 * The figures of the one product read of each kind, metres and kilograms. A kind
 * without a figure here has only its ranges.
 *
 * - `tennis`: Babolat Pure Drive Gen11, a strung head of 645 cm2
 *   (https://www.babolat.com/us/pure-drive-gen11-unstrung/100-101552.html). Its maker
 *   gives no width or length, so both are estimates of the frame round such a head.
 * - `tableTennis`: Butterfly Timo Boll ALC, a blade of 157 by 150 mm, to which its
 *   handle adds 100 mm
 *   (https://www.butterflyonline.com/butterfly-blade-specifications).
 * - `padel`: HEAD Gravity Motion 2027, 360 g
 *   (https://www.head.com/en_US/product/gravity-motion-2027-224027).
 */
export const RACKET_MODELS: Readonly<
  Record<
    AutoMovieArchetypeRacket.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeRacket.Dimension, number>>>
  >
> = {
  tennis: { headWidth: 0.269, headLength: 0.355 },
  badminton: {},
  squash: {},
  tableTennis: { headWidth: 0.15, headLength: 0.157 },
  padel: { mass: 0.36 },
};
