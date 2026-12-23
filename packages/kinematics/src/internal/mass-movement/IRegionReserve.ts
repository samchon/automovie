/** How far a place is inside a region, or outside of it. */
export interface IRegionReserve {
  /** Metres, negative outside, infinite where the region has no end. */
  readonly reserve: number;

  /** Level unit direction in which it is least. */
  readonly x: number;
  readonly z: number;

  /** Number of the nearest side, or -1 where there is none. */
  readonly side: number;
}
