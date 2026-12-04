import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { STORED } from "../STORED";

export function stored(relief: IAutoMovieLoftRelief): number {
  const heights: ExpandedHeights = relief.heights;
  return heights[STORED] ?? heights.length;
}

type ExpandedHeights = readonly number[] & { readonly [STORED]?: number };
