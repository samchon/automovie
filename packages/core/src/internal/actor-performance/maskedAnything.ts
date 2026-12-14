import type { IAutoMovieMaskedChannels } from "./IAutoMovieMaskedChannels";

/**
 * Whether a mask record carries anything worth reporting.
 */
export function maskedAnything(masked: IAutoMovieMaskedChannels): boolean {
  return masked.bones.length > 0 || masked.root || masked.expression;
}
