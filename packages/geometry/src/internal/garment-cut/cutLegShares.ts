import type {
  IAutoMovieGarmentLeg,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cutCross } from "./cutCross";
import { cutLength } from "./cutLength";

/**
 * Shares of their lengths, strictly between the ends, at which both legs of a
 * dart get a vertex.
 *
 * A corner of either leg and a line drawn across either are stations of both, so
 * the sewn legs meet vertex to vertex.
 */
export function cutLegShares(
  legs: readonly [IAutoMovieGarmentLeg, IAutoMovieGarmentLeg],
  lines: readonly (readonly IAutoMovieVector2[])[],
  near: number,
  spacing: number = Infinity,
): number[] {
  const stops: number[] = [1];
  let reach: number = 0;
  for (const { points, sampled } of legs) {
    const length: number = cutLength(points);
    reach = Math.max(reach, length);
    let passed: number = 0;
    for (let i: number = 1; i < points.length; ++i) {
      const chord: number = cutLength([points[i - 1]!, points[i]!]);
      for (const t of cutCross(points[i - 1]!, points[i]!, lines, near))
        stops.push((passed + chord * t) / length);
      passed += chord;
      if (i < points.length - 1 && (!sampled ||
        spacing === Infinity))
        stops.push(passed / length);
    }
  }
  const shares: number[] = [];
  let from: number = 0;
  for (const to of stops.sort((s: number, t: number): number => s - t)) {
    if ((to - from) * reach <= near) continue;
    const count: number = Math.max(1, Math.ceil((to - from) * reach / spacing));
    if (count >= 0xffffffff) throw new RangeError("Invalid dart leg");
    for (let j: number = 1; j < count; ++j)
      shares.push(from + (to - from) * (j / count));
    shares.push(to);
    from = to;
  }
  if (shares.pop() !== 1) throw new RangeError("Invalid dart leg");
  return shares;
}
