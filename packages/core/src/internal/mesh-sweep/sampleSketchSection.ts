import type { IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { prepareSketchSection } from "./prepareSketchSection";

/** Evaluate one sketch section sample at loop parameter `v` in turns. */
export function sampleSketchSection(
  section: IAutoMovieSweepSectionSketch,
  v: number,
): IAutoMovieSweepSectionSketch.ISample {
  return prepareSketchSection(section).sample(v);
}
