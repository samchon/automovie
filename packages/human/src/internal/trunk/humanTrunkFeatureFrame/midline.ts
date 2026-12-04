import type { IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { create } from "./create";

export function midline(
  y: number,
  place: number,
  side: "front" | "back",
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  return create([place, y, 0], [side === "front" ? 1 : -1, 0, 0]);
}
