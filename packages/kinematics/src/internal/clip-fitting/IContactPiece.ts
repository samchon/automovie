import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

/** Enclosures on one side of every source key, in the support frame. */
export interface IContactPiece {
  readonly start: number;
  readonly end: number;
  readonly fixed: boolean;
  /** Exact power coefficients when both translation and its clock are representable. */
  readonly height?: readonly number[];
  readonly coefficients?: readonly (readonly number[])[];
  /** Strict monotonicity of squared speed when the coefficients themselves need intervals. */
  readonly speedMonotone?: (a: number, b: number) => boolean;
  readonly origin?: number;
  readonly duration?: number;
  /** Exact relative affine displacement and its clock, before dividing by time. */
  readonly affine?: {
    readonly delta: readonly number[];
    readonly height: number;
    readonly duration: number;
  };
  /** A polynomial height with at least one demonstrably nonzero coefficient. */
  readonly leavesPlane: boolean;
  readonly cut: boolean;
  readonly cutAfter: boolean;
  readonly uncertainCut?: boolean;
  /** Height followed by the three relative velocity components. Null at an unresolved branch. */
  readonly read: (start: number, end: number) => readonly [Range, Range, Range, Range] | null;
}
