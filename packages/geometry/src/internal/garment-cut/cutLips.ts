import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ICutRun } from "./ICutRun";
import { cutCross } from "./cutCross";
import { cutLength } from "./cutLength";
import { cutMark } from "./cutMark";

/**
 * Give the lips of a panel's openings a station wherever a line drawn on the panel meets
 * them. It comes before the seams are matched, so what is sewn to a lip receives it too.
 */
export function cutLips(
  { openings = [] }: Pick<IAutoMovieGarmentPanel, "openings">,
  line: readonly IAutoMovieVector2[],
  runs: ReadonlyMap<string, ICutRun>,
  near: number,
): void {
  for (const { id, points } of openings.flatMap(({ lips }) => lips)) {
    const run: ICutRun = runs.get(id)!;
    let passed: number = 0;
    for (let i: number = 1; i < points.length; ++i) {
      const [a, b] = [points[i - 1]!, points[i]!];
      const chord: number = cutLength([a, b]);
      for (const t of cutCross(a, b, [line], near))
        cutMark(run, (passed + chord * t) / run.length);
      passed += chord;
    }
  }
}
