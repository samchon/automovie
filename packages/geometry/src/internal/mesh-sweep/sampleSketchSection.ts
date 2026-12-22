import type { IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { prepareSketchSection } from "./prepareSketchSection";

/**
 * Evaluate one sketch section sample at loop parameter `v` in turns.
 *
 * Lines and cubic Beziers are evaluated with their exact derivatives; see
 * `prepareSketchSection` for admission and the arc-length table.
 */
export function sampleSketchSection(
  section: IAutoMovieSweepSectionSketch,
  v: number,
): IAutoMovieSweepSectionSketch.ISample {
  return prepareSketchSection(section).sample(v);
}
