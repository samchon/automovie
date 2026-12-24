import type { IMeshGapTriangle } from "./IMeshGapTriangle";

/** The running least squared distance of one walk. */
export interface IMeshGapBest {
  distance2: number;

  /** The first surface's triangle of the pair at that distance. */
  first?: IMeshGapTriangle;

  /** The second surface's triangle of that pair. */
  second?: IMeshGapTriangle;
}
