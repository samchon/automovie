import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionAround } from "./humanConicSectionAround";

/**
 * Finds the nearest extreme on each side of the feature anchor.
 *
 * Wraps closed layouts. A layout without an extreme throws.
 */
export function humanConicSectionFrame(
  k: number,
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieHumanConicSection.FrameResult {
  const K: number = layout.anchors.length;
  function extreme(j: number): boolean {
    return ["u", "v"].includes(layout.anchors[j]!.kind);
  }
  return [
    humanConicSectionAround((k + K - 1) % K, K, -1, extreme, "frame"),
    humanConicSectionAround((k + 1) % K, K, 1, extreme, "frame"),
  ];
}
