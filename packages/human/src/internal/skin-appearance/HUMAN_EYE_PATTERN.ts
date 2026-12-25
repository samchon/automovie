import type { IHumanEyePattern } from "./IHumanEyePattern";

/**
 * An eye whose person gives no pattern of their own. The values are an artist's and not measured.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): the fibres, the ring and the edge at the defaults of its iris generator
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the number of vessels and their strength
 */
export const HUMAN_EYE_PATTERN: IHumanEyePattern = {
  fibers: 180,
  contrast: 0.58,
  ring: 0.38,
  limbalWidth: 0.085,
  limbalDarkness: 0.75,
  vessels: 52,
  redness: 1,
};
