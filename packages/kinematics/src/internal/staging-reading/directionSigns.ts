import type { IAutoMovieDirections } from "@automovie/interface";

import type { IMirror } from "./IMirror";

/**
 * What becomes of the six directions between two frames whose axes a symmetry turns over.
 *
 * A turn changes as the shift along its axis does, and once more for a mirror.
 */
export function directionSigns(
  { hand, signs }: Pick<IMirror, "hand" | "signs">,
): Readonly<Record<keyof IAutoMovieDirections, number>> {
  const { x, y, z } = signs;
  return { x, y, z, turnX: hand * x, turnY: hand * y, turnZ: hand * z };
}
