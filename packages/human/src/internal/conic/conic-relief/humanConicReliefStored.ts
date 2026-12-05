import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { HUMAN_CONIC_RELIEF_STORED } from "./HUMAN_CONIC_RELIEF_STORED";

/** How many heights a net's module stores: its half's for a mirrored net, none for a twin, and all of them for a net written whole. */
export function humanConicReliefStored(relief: IAutoMovieLoftRelief): number {
  const heights: ExpandedHeights = relief.heights;
  return heights[HUMAN_CONIC_RELIEF_STORED] ?? heights.length;
}

type ExpandedHeights = readonly number[] & { readonly [HUMAN_CONIC_RELIEF_STORED]?: number };
