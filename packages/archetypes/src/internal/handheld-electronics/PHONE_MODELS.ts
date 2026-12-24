import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";

/**
 * Handsets as their maker measures them.
 *
 * @reference Apple, iPhone 16 specifications,
 *   https://support.apple.com/en-us/121029: `iphone16`.
 * @reference Apple, iPhone 16 Plus specifications,
 *   https://support.apple.com/en-us/121030: `iphone16Plus`.
 */
export const PHONE_MODELS: Readonly<
  Record<
    AutoMovieArchetypePhone.Model,
    Readonly<Record<AutoMovieArchetypePhone.Dimension, number>>
  >
> = {
  iphone16: { width: 0.0716, height: 0.1476, thickness: 0.0078, mass: 0.17 },
  iphone16Plus: {
    width: 0.0778,
    height: 0.1609,
    thickness: 0.0078,
    mass: 0.199,
  },
};
