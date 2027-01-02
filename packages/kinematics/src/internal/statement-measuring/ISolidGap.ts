import type { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

/** The distance of one pair of solids at a pose, with its change. */
export interface ISolidGap {
  /** Number of the pair in the solids. */
  readonly pair: number;

  /** Inner link of a containment goal, whose outer links are alternatives. */
  readonly inner?: number;

  /** Metres between the surfaces, negative for a depth. */
  readonly distance: number;

  /** Original bounds, kept through pair selection without evaluating the low part. */
  readonly reading?: AutoMoviePhysicsClearanceReading.IReading;

  /** Whether it is the distance itself and no bound of it. */
  readonly exact: boolean;

  /** Change with each unknown, then per second while none of them moves. */
  readonly change: Float64Array;

  /** Columns projected for the pose solver, including drift when needed. */
  readonly indices?: readonly number[];

  /** Whether the last entry of `change` is known. */
  readonly drifts: boolean;

  /** Set where `change` is zero because the reader said that nobody asks for it at this distance. */
  readonly beyond?: true;
}
