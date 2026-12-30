import type { IAutoMovieModelShapeLoft, IAutoMovieVector3 } from "@automovie/interface";

import { drawingBudget } from "./drawingBudget";
import { quarterStep } from "./quarterStep";

/** Apply one station schedule to the perimeter, wall and every opening. */
export function refineLoftRows(
  curves: readonly IAutoMovieModelShapeLoft.ICurve[],
  surfaces: readonly IAutoMovieVector3[][][],
): IAutoMovieVector3[][][] {
  const rows = surfaces[0]!.length;
  const intervals = new Map<number, IAutoMovieModelShapeLoft.ICurve>();
  let total = rows;
  for (const curve of curves) {
    const { after, segments, axis, quarter } = curve;
    if (!Number.isInteger(after) || after < 0 || after >= rows - 1 || intervals.has(after))
      throw new RangeError("Each loft curve must name a distinct interval between sections.");
    if (!Number.isSafeInteger(segments) || segments < 2)
      throw new RangeError("A loft curve requires at least two whole steps.");
    if ((axis !== "x" && axis !== "y" && axis !== "z") || (quarter !== "start" && quarter !== "end"))
      throw new RangeError("A loft curve requires a station axis and a tangent end.");
    intervals.set(after, curve);
    total += segments - 1;
  }
  drawingBudget(total * surfaces.reduce((sum, surface) => sum + surface[0]!.length, 0));
  const output: IAutoMovieVector3[][][] = surfaces.map(() => []);
  for (let i = 0; i < rows; ++i) {
    for (let j = 0; j < surfaces.length; ++j) output[j]!.push(surfaces[j]![i]!);
    const curve = intervals.get(i);
    if (curve === undefined) continue;
    const { axis, segments, quarter } = curve;
    for (let k = 1; k < segments; ++k) {
      const [station, blend] = quarterStep(quarter, k / segments);
      const tx = axis === "x" ? station : blend;
      const ty = axis === "y" ? station : blend;
      const tz = axis === "z" ? station : blend;
      for (let j = 0; j < surfaces.length; ++j) {
        const surface = surfaces[j]!;
        const next = surface[i + 1]!;
        output[j]!.push(surface[i]!.map((a, index) => {
          const b = next[index]!;
          return {
            x: a.x + tx * (b.x - a.x),
            y: a.y + ty * (b.y - a.y),
            z: a.z + tz * (b.z - a.z),
          };
        }));
      }
    }
  }
  return output;
}
