/**
 * Linear reflectance of the skin under the eye over the same person's ordinary
 * skin, per sRGB channel, where the shade is deepest.
 *
 * How dark it is follows another renderer, 3.2 CIELAB units of lightness on skin of
 * L* 71, a* 12, b* 19. Its colour follows measurement, for that renderer takes least from
 * blue, which turns the skin 2.3 units bluer and looks grey. Unverified: the
 * measurement names no illuminant, taken here as D65, and saw only women with dark
 * circles.
 *
 * @reference Humanoit src/skin/material.js at ab8ca9cf (MIT), `sampleSkin`: the
 *   absorption `exp(-0.24 (0.39, 0.53, 0.27))` at its own default, for the darkness
 *   alone; https://github.com/azakhary/humanoit
 * @reference Tan et al. 2021, Skin Res Technol 27:1023-1028, tables 1 and 2, mean of all
 *   grades of both types: under the eyes of 269 Chinese women the skin was 7 to 17 units
 *   darker than the cheek, and for each unit 0.21 redder and 0.01 bluer.
 */
export const HUMAN_SHADE_REFLECTANCE: readonly [number, number, number] = [
  0.915, 0.883, 0.877,
];
