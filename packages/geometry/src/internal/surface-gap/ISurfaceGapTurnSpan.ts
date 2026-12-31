/**
 * A part of a way on which one feature of a surface alone is the nearest.
 *
 * A neighbour counts as another feature once its vector to the centre differs by more than rounding can hide,
 * which is about 1e-7 of the size of the triangles. Up to there `turn` counts it.
 *
 * Where the centre may lie beside the way, a feature counts wherever it can be the nearest to such a centre.
 * Within about three times that length a corner of level triangles, or an end of an edge that goes on in
 * line, can then count as a feature too. The part ends early there, never late.
 *
 * Both ends are 0 where another place is as near from the begin on and no later part is free of it.
 */
export interface ISurfaceGapTurnSpan {
  /** Share of the way up to which a tie of the begin may last, 0 without one. */
  readonly from: number;
  /** Share of the way up to which no other feature can be as near. */
  readonly to: number;
  /** Radians by which the normal between both differs from that of the begin at most. */
  readonly turn: number;
}
