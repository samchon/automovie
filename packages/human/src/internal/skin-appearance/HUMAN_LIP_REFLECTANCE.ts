/**
 * Linear reflectance of the bare vermilion over the same person's cheek, per sRGB
 * channel, on either lip.
 *
 * Red of the lower lip is held at one instead of 1.01, for no vertex is lighter than its skin.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the colour of a bare lip over the skin's
 */
export const HUMAN_LIP_REFLECTANCE: Readonly<Record<"lower" | "upper", readonly [number, number, number]>> = {
  upper: [0.94, 0.46, 0.54],
  lower: [1, 0.52, 0.6],
};
