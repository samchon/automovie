/**
 * Linear factor of the white of an eye over the prepared eye material.
 *
 * ESTIMATE: a warm white, half as yellow as the default of a character's
 * eye, sRGB (0.91, 0.86, 0.8), which reads as an old one's.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): that default
 */
export const HUMAN_SCLERA_WHITE: readonly [number, number, number] = [
  0.70, 0.655, 0.60,
];
