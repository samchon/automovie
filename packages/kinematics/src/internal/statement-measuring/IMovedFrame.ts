import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A frame in the world with how every unknown moves it. */
export interface IMovedFrame {
  /** Its place and attitude. */
  readonly at: IAutoMovieRigidTransform;

  /**
   * Six rows in world axes, metres and then radians. There is one column for each unknown,
   * and the last one is its velocity per second while no unknown moves.
   */
  readonly columns: Float64Array;

  /** Whether that velocity is known. */
  readonly drifts: boolean;

  /** Scene columns on the chain, in increasing order, without the drift. */
  readonly active?: readonly number[];

  /** A fixed attachment on a single unbroken tree, when known. */
  readonly chain?: {
    /** Only frames of the very same sweep may cancel a common motion. */
    readonly sweep: object;
    /** Moving prescribed freedoms of the chain, including the root, in increasing order. */
    readonly moving: readonly number[];
    /** Replace the drift with that of the unshared prescribed freedoms. */
    readonly without: (shared: readonly number[]) => Float64Array;
  };
}
