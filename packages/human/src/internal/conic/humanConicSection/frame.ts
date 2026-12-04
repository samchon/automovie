import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { around } from "./around";

export function frame(
  k: number,
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieHumanConicSection.FrameResult {
  const K: number = layout.anchors.length;
  function extreme(j: number): boolean {
    return ["u", "v"].includes(layout.anchors[j]!.kind);
  }
  return [
    around((k + K - 1) % K, K, -1, extreme, "frame"),
    around((k + 1) % K, K, 1, extreme, "frame"),
  ];
}
