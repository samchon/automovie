import type { IModelSource } from "./IModelSource";

/**
 * Name each joint of a model that a coupling reads or moves.
 *
 * Such a joint keeps its coordinate where it is held at 0. Its law then still binds the
 * other one, whose value would be free without it.
 */
export function coupledJoints(
  { affordances, entity }: Pick<IModelSource, "affordances" | "entity">,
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
  return coupled;
}
