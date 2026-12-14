import type { IAutoMovieMaskedContent } from "@automovie/interface";

/**
 * What one mask trimmed, before the action and actor that own it are known.
 * Stated once, off IAutoMovieMaskedContent, so the three channels cannot
 * be listed differently in the two places that read them.
 */
export type IAutoMovieMaskedChannels = Pick<
  IAutoMovieMaskedContent,
  "bones" | "root" | "expression"
>;
