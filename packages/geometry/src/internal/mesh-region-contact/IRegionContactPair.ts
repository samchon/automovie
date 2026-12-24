import type { IRegionContactWitness } from "./IRegionContactWitness";
import type { IRegionContactDepth } from "./IRegionContactDepth";

/** Where two regions of one posed mesh meet, or one region meets itself. */
export interface IRegionContactPair extends IRegionContactDepth {
  /** The two region names, in the regions' order; equal for one region. */
  regions: readonly [string, string];

  /** Strictly crossing triangle pairs between the regions. */
  crossings: number;

  /** Area of the distinct crossing triangles of both regions, square metres. */
  crossingArea: number;

  /**
   * Area in contact, square metres: half the area of both regions' triangles
   * that cross the other region or face it within the margin.
   */
  contactArea: number;

  /** The distinct crossing triangles of both regions, in ascending order. */
  triangles: number[];

  /** First strict crossing, otherwise the lowest facing pair by ordinal. */
  witness?: IRegionContactWitness;
}
