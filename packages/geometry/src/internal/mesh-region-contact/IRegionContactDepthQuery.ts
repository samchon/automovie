import type { IRegionContactDepth } from "./IRegionContactDepth";

/** Read one pair's depth from a posed surface and ordered triangle pairs. */
export interface IRegionContactDepthQuery {
  (
    low: number,
    high: number,
    crossings: readonly number[],
  ): IRegionContactDepth;
}
