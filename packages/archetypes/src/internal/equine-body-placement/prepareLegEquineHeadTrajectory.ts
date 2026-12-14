import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";

/** Prepare the fixed neck and head endpoints for a candidate leg. */
export function prepareLegEquineHeadTrajectory(
  from: IEquineHeadReachTurn,
  to: IEquineHeadReachTurn,
): (share: number) => IEquineHeadReachTurn {
  // Godot's Quaternion::slerp selects a hemisphere from the endpoint dot.
  // Each candidate checks the same endpoints at every clearance share.
  const neck: (share: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareSlerp(from.neck, to.neck);
  const head: (share: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareSlerp(from.head, to.head);
  return (share: number): IEquineHeadReachTurn => ({
    neck: neck(share),
    head: head(share),
  });
}
