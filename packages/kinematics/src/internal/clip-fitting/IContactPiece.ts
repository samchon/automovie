import type { AutoMovieGeometryOutwardIntervalOperations as O } from "@automovie/geometry";

type Range = O.IOutwardInterval;

/** Enclosures on one side of every source key, in the support frame. */
export interface IContactPiece {
  readonly start: number;
  readonly end: number;
  readonly fixed: boolean;
  /** A polynomial height with at least one demonstrably nonzero coefficient. */
  readonly leavesPlane: boolean;
  readonly cut: boolean;
  readonly cutAfter: boolean;
  /** Height followed by the three relative velocity components. Null at an unresolved branch. */
  readonly read: (start: number, end: number) => readonly [Range, Range, Range, Range] | null;
}
