/** Mutable scratch record filled by `evalPackedSolidSD` with zero heap allocations. */
export interface ISolidDistanceHit {
  sd: number;
  dist2: number;
  cx: number;
  cy: number;
  cz: number;
  nx: number;
  ny: number;
  nz: number;
  station: number;
  share: number;
}
