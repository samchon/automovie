import type { IChartPoint } from "./IChartPoint";
import type { IChartRegion } from "./IChartRegion";
import { locateChartPoint } from "./locateChartPoint";
import { prepareChartRegions } from "./prepareChartRegions";

/**
 * Prepare the search for the point of a surface at a coordinate of its chart.
 *
 * Every vertex belongs to one region and has there a coordinate `u` along it
 * and a coordinate `v` that comes round after `period`, as on a tube. A place
 * in a triangle takes its barycentric weights in the chart. A place outside
 * every triangle takes the nearest point in the chart. A triangle between two
 * regions counts in each of them with its corners there alone.
 *
 * A region may close in one vertex at its first or last `u`, as a tube does at
 * its cap. That vertex stands for every `v`, so a place between it and the rim
 * keeps its share of the way along the rim.
 *
 * The chart is copied. Each region prepares its search at its first place.
 *
 * @param chart Flat `[region, u, v]` for each vertex, regions counted from 0,
 *   and three vertex indices for each triangle.
 * @param period Finite positive length of a turn in `v`.
 * @returns The point at a place, or null in a region without a triangle.
 */
export function prepareLocateChartPoint(
  chart: { coordinates: ArrayLike<number>; indices: ArrayLike<number> },
  period: number,
): (region: number, u: number, v: number) => IChartPoint | null {
  const regions = prepareChartRegions(chart, period);
  return (region: number, u: number, v: number): IChartPoint | null => {
    const found: IChartRegion | null = regions(region);
    return found === null ? null : locateChartPoint(found, u, v);
  };
}
