import { AutoMovieGeometryPoseResolutionOperations } from "@automovie/geometry";
import type { IAutoMovieRigCouplingSwing } from "@automovie/interface";

import type { IHumanJointFollow } from "../humanoid-rom/IHumanJointFollow";
import { ROW_MISS } from "./ROW_MISS";
import { sampleLaw } from "./sampleLaw";

/**
 * The turn of a girdle by the angle of the arm beside the girdle itself.
 *
 * The law states the turn `t` at a raise `e` that counts from the chest. An arm that is raised to
 * the side then stands at `e - t` beside the girdle, so the rows state `t` there. Ahead the girdle
 * turns across the raise and the angle beside it is another one: in the middle between level and
 * overhead the girdle of the rig turns some two degrees more than the law, and at both ends as much.
 */
export function girdleRows(
  follow: IHumanJointFollow,
): readonly IAutoMovieRigCouplingSwing.IRow[] {
  // A miss of the turn also moves the angle beside the girdle, which is steeper by this much.
  const miss: number = ROW_MISS * (1 - follow.share);
  const law = (raise: number): number => AutoMovieGeometryPoseResolutionOperations.jointFollowTurn(
    follow,
    raise,
  );
  return [
    ...(follow.after > 0 ? [{ angle: 0, follower: 0 }] : []),
    ...sampleLaw(Math.max(0, follow.after), 180, law, miss).map((
      { at, value },
    ) => ({ angle: at - value, follower: value })),
  ];
}
