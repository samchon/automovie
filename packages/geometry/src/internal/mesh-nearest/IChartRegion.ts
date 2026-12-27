import type { IChartPoint } from "./IChartPoint";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";

/** One region unwrapped onto a strip, with its own corners and caps. */
export interface IChartRegion {
  readonly period: number;
  readonly low: number;
  readonly high: number;
  readonly caps: readonly ((u: number, v: number) => IChartPoint | null)[];
  readonly nearest: (point: ArrayLike<number>) => INearestSurfacePoint | null;
  readonly point: (found: INearestSurfacePoint) => IChartPoint;
}
