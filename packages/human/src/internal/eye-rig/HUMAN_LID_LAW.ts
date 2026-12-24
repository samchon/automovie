import type { IHumanLidLaw } from "./IHumanLidLaw";

/**
 * The ways of the lids under the lid channels and with the eye.
 *
 * The upper lid closes the eye alone, as it nearly does in life.
 *
 * Derived: the other channels divide the turns that HM08's margins make about
 * the centre of the globe by the opening of that head, rounded to a hundredth.
 * `convertHumanFaceLaws` reads the turns.
 *
 * Over 40 degrees of vertical gaze the upper margin moves 9.1 mm and the lower
 * one 2.2 mm, alike in both directions.
 * Derived: `2 r cos(rest) sin(20 g)` on a globe of 12 mm gives the lower lid a
 * share `g` of 0.32.
 * ESTIMATE: the upper lid takes the whole turn. The formula gives 1.18, but the
 * markers sat on the lashes ahead of the globe, and a lid that outran the eye
 * would cover the pupil in down-gaze.
 *
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2): the turns
 *   of the lids in its CC0 targets `eyeWide`, `eyeSquint` and `cheekSquint`.
 * @reference J. V. P. Leite et al., Braz. J. Med. Biol. Res. 39, 2006,
 *   1651-1657, doi:10.1590/S0100-879X2006001200017: the vertical follow.
 */
export const HUMAN_LID_LAW: IHumanLidLaw = {
  channels: {
    eyeBlink: { upper: 1, lower: 0 },
    eyeWide: { upper: -0.25, lower: 0 },
    eyeSquint: { upper: 0, lower: 0.27 },
    cheekSquint: { upper: 0, lower: 0.1 },
  },
  follow: { upper: 1, lower: 0.32 },
};
