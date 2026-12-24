import type { IModelSource } from "./IModelSource";

/**
 * Name each joint of a model that a coupling reads or moves.
 *
 * Such a joint keeps its coordinate where it is held at 0. Its law then still binds the
 * other one, whose value would be free without it.
 */
export function coupledJoints(
  { affordances, entity, statedRig }: Pick<
    IModelSource,
    "affordances" | "entity" | "statedRig"
  >,
): ReadonlySet<string> {
  const coupled: Set<string> = new Set();
  if (entity === null)
    for (const { id, follows } of affordances)
      if (follows?.type === "ratio" || follows?.type === "table")
        coupled.add(id).add(follows.id);
  for (const { bone, joint } of entity?.rig.bones ?? []) {
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    if (joint.coupling !== undefined)
      coupled.add(bone).add(joint.coupling.leader);
    if (joint.interlock !== undefined)
      coupled.add(bone).add(joint.interlock.by);
  }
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
  return coupled;
}
