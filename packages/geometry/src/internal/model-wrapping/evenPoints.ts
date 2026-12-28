import type { IAutoMovieVector3 } from "@automovie/interface";

import { distance } from "../vectors/vector3";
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
  let step: number = line.length > 1 ? distance(line[0]!, line[1]!) : 0;
  for (let i: number = 1; i < bars; ++i) {
    const at: number = (total * i) / bars;
    while (passed + step < at && next + 1 < line.length) {
      passed += step;
      ++next;
      step = distance(line[next - 1]!, line[next]!);
    }
    const from: IAutoMovieVector3 = line[next - 1]!;
    if (step === 0) {
      out.push(from);
    } else {
      const to: IAutoMovieVector3 = line[next]!;
      const share: number = Math.min(1, (at - passed) / step);
      out.push({
        x: from.x + (to.x - from.x) * share,
        y: from.y + (to.y - from.y) * share,
        z: from.z + (to.z - from.z) * share,
      });
    }
  }
  if (!closed) out.push(line.at(-1)!);
  return out;
}
