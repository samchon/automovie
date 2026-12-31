import type { IAutoMovieRigFreedom } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";

/**
 * Name each joint of a model that a coupling reads or moves, or whose value narrows the
 * range of another coordinate.
 *
 * Such a joint keeps its coordinate where it is held at 0. Its law then still binds the
 * other one, whose value would be free without it.
 */
export function coupledJoints(
  { joints, statedRig }: Pick<IModelSource, "joints" | "statedRig">,
): ReadonlySet<string> {
  const coupled: Set<string> = new Set();
  for (const tie of statedRig?.couplings ?? []) {
    if (tie.type === "table" || tie.type === "rod")
      coupled.add(tie.leader.of).add(tie.follower.of);
    else if (tie.type === "sum")
      for (const { coordinate, times } of tie.terms) {
        coupled.add(coordinate.of);
        if (times) coupled.add(times.of);
      }
    else if (tie.type === "swing") coupled.add(tie.follower.of);
    else if (tie.type === "latch") coupled.add(tie.locked.of).add(tie.by.of);
  }
  const lead = ({ rangeBy }: Pick<IAutoMovieRigFreedom, "rangeBy">): void => {
    if (rangeBy !== undefined) coupled.add(rangeBy.coordinate.of);
  };
  (statedRig?.coordinates ?? []).forEach(lead);
  for (const { motion } of joints)
    if (motion !== undefined)
      (motion.type === "ball" ? [motion.x, motion.y, motion.twist] : motion.axes).forEach(lead);
  return coupled;
}
