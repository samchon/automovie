import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, distance, subtract } from "../vectors/vector3";
import { runLength } from "./runLength";

/**
 * The ends of `bars` stretches of equal run along a line through points. A closed line does
 * not repeat its first point, neither here nor in the answer.
 */
export function evenPoints(
  points: readonly IAutoMovieVector3[],
  closed: boolean,
  bars: number,
): IAutoMovieVector3[] {
  const line: readonly IAutoMovieVector3[] = closed
    ? [...points, points[0]!]
    : points;
  const total: number = runLength(points, closed);
  const out: IAutoMovieVector3[] = [line[0]!];
  let next: number = 1;
  let passed: number = 0;
  for (let i: number = 1; i < bars; ++i) {
    const at: number = (total * i) / bars;
    let step: number = distance(line[next - 1]!, line[next]!);
    while (passed + step < at && next + 1 < line.length) {
      passed += step;
      ++next;
      step = distance(line[next - 1]!, line[next]!);
    }
    const from: IAutoMovieVector3 = line[next - 1]!;
    out.push(
      step === 0
        ? from
        : addScaled(
            from,
            subtract(line[next]!, from),
            Math.min(1, (at - passed) / step),
          ),
    );
  }
  if (!closed) out.push(line.at(-1)!);
  return out;
}
