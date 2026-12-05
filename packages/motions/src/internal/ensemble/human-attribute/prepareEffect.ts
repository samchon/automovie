import type { IAutoMovieMotionHumanAttributeEffects } from "@automovie/interface";

/**
 * Prepare an effect's value at an attribute's value
 * (`HUMAN_ATTRIBUTE_EFFECTS`): linear between its ends; the neutral value
 * when the attribute is absent.
 * Parameter effect: The effect.
 * Returns: The effect's value at an attribute in [0, 1]; an absent one reads
 * as `neutral`.
 */
export function prepareEffect(
  effect: IAutoMovieMotionHumanAttributeEffects.IEffect,
): (value: number | undefined, neutral: number) => number {
  const low: number = effect.low;
  const change: number = effect.high - effect.low;
  return (value: number | undefined, neutral: number): number =>
    low + change * (value ?? neutral);
}
