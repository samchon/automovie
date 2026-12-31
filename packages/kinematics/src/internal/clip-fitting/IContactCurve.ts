import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

/** A single source channel on one key interval. Coefficients use the unit clock. */
export interface IContactCurve {
  readonly read: (time: Range) => readonly (readonly [value: Range, rate: Range])[];
  readonly fixed: boolean;
  readonly coefficients: readonly (readonly Range[])[] | null;
  readonly origin: number;
  readonly duration: Range;
}
