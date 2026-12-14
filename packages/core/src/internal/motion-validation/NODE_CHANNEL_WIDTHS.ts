import type { IAutoMovieNodeChannel } from "@automovie/interface";

/**
 * Per-keyframe value width of the node channels that fix one. `weights` is
 * absent on purpose: a morph-target vector is as wide as the model has
 * targets, so no width can be asserted for it.
 */
export const NODE_CHANNEL_WIDTHS: Partial<
  Record<IAutoMovieNodeChannel["path"], number>
> = {
  translation: 3,
  rotation: 4,
  scale: 3,
};
