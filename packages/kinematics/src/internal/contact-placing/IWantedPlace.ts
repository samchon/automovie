import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IReachSpot } from "./IReachSpot";

/** Where an end would stand if nothing limited it, seen from its ground. */
export interface IWantedPlace {
  /** The supporting frame in the world at the comparison time. */
  readonly ground: IAutoMovieRigidTransform;

  /** The end in the ground's frame, before the half turn between two surfaces. */
  readonly tip: IAutoMovieRigidTransform;

  /** The origin of the link from which the chain begins, at the same second. */
  readonly carrier: IAutoMovieRigidTransform;

  /** The first joint of the chain at the begin, in the middle and at the end, over the ground's own plane. */
  readonly spots: readonly IReachSpot[];

  /** The value of each coordinate from the root to the end in the middle. The others are not read. */
  readonly values: Float64Array;
}
