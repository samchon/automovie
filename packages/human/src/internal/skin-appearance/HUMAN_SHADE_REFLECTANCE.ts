/**
 * Linear reflectance of the skin under the eye over the same person's ordinary
 * skin, per sRGB channel, where the shade is deepest.
 *
 * How dark it is follows `sampleSkin` of Humanoit's src/skin/material.js at
 * ab8ca9cf (MIT), which absorbs `exp(-0.24 (0.39, 0.53, 0.27))` there at its own
 * default: 3.2 CIELAB units of lightness on skin of L* 71, a* 12, b* 19.
 *
 * Its colour follows measurement. The source takes least from blue, which turns
 * the skin 2.3 units bluer and looks grey. In 269 Chinese women the skin under the
 * eye was 7 to 17 units darker than the cheek, 0.21 redder per unit and neither
 * bluer nor yellower, -0.01 per unit (Tan et al. 2021, Skin Res Technol
 * 27:1023-1028, tables 1 and 2, mean of all grades of both types). The ratio gives
 * these differences on that skin. Unverified: the paper names no illuminant, taken
 * here as D65, and measured only women with dark circles.
 */
export const HUMAN_SHADE_REFLECTANCE: readonly [number, number, number] = [
  0.915, 0.883, 0.877,
];
