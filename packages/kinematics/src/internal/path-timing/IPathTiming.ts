import type { IPathKnot } from "./IPathKnot";

/** Independent of a requested schedule. Keep both squared-speed profiles. */
export interface IPathTiming {
  readonly knots: readonly IPathKnot[];
  readonly fast: readonly number[];
  readonly slow: readonly number[];
  readonly minimum: number;
  /** Infinite if the limiting slow profile stalls on a positive length. */
  readonly maximum: number;
}
