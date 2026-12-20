import type { IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { prepareSketchSection } from "./prepareSketchSection";

/**
 * Evaluate one sketch section sample at loop parameter `v` in turns.
 *
 * Exact line, rational-quadratic conic and cubic Bezier evaluation and
 * derivatives follow Piegl and Tiller, *The NURBS Book* (1997) Ch. 1.4; see
 * `prepareSketchSection` for admission and the arc-length table.
 */
export function sampleSketchSection(
  section: IAutoMovieSweepSectionSketch,
  v: number,
): IAutoMovieSweepSectionSketch.ISample {
  return prepareSketchSection(section).sample(v);
}
