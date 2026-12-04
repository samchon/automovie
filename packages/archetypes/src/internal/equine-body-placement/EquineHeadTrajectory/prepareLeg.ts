import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import * as EquineHeadReach from "../EquineHeadReach";

/** Prepare the fixed neck and head endpoints for a candidate leg. */
export function prepareLeg(
  from: EquineHeadReach.ITurn,
  to: EquineHeadReach.ITurn,
): (share: number) => EquineHeadReach.ITurn {
  // Godot's Quaternion::slerp selects a hemisphere from the endpoint dot.
  // Each candidate checks the same endpoints at every clearance share.
  const neck: (share: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.neck, to.neck);
  const head: (share: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.head, to.head);
  return (share: number): EquineHeadReach.ITurn => ({
    neck: neck(share),
    head: head(share),
  });
}
