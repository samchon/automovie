/** Rectangular cell range `[r0, r1) x [c0, c1)` excluded from a quad grid to form an opening loop. */
export interface IQuadGridHole {
  readonly id: string;
  readonly r0: number;
  readonly r1: number;
  readonly c0: number;
  readonly c1: number;
}
