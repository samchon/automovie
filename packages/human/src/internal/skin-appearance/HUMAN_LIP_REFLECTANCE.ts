/**
 * Linear reflectance of the vermilion over the same person's cheek, per sRGB
 * channel.
 *
 * Source: mean lip and cheek CIELAB of 202 East Asian adults (Jiang et al.
 * 2018), converted to linear sRGB and divided. Unverified: the paper does not
 * state its illuminant, taken here as D65, and other populations were not
 * measured.
 */
export const HUMAN_LIP_REFLECTANCE: readonly [number, number, number] = [
  0.769, 0.67, 0.773,
];
