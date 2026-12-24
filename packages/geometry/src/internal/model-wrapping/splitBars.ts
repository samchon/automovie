import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, distance, subtract } from "../vectors/vector3";
import { shareBars } from "./shareBars";

/** The bars of a line cut into `bars` pieces, each piece on the bar it comes from. */
export function splitBars<Mark>(
  points: readonly IAutoMovieVector3[], marks: readonly Mark[], bars: number,
): { points: IAutoMovieVector3[]; marks: Mark[] } {
  const counts: number[] = shareBars(
    marks.map((_, i) => distance(points[i]!, points[i + 1]!)),
    bars,
  );
  const out: IAutoMovieVector3[] = [points[0]!];
  const own: Mark[] = [];
  for (const [i, count] of counts.entries()) {
    const way: IAutoMovieVector3 = subtract(points[i + 1]!, points[i]!);
    for (let k: number = 1; k <= count; ++k) {
      out.push(
        k === count ? points[i + 1]! : addScaled(points[i]!, way, k / count),
      );
      own.push(marks[i]!);
    }
  }
  return { points: out, marks: own };
}
