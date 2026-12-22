import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { Rigs } from "../performance/retainedRigs";
import type { RideRoot } from "./RideRoot";

/**
 * Put every rider's reference on its carrier before the goals of its limbs are read.
 *
 * The spans of one performer never overlap, because a base has one controller at
 * a time, so the first that answers is the only one.
 */
export function carryRiders(
  roots: ReadonlyMap<string, readonly RideRoot[]>,
  rigs: Rigs,
  goals: ReadonlyMap<string, ApplyGoals>,
): ReadonlyMap<string, ApplyGoals> {
  if (!roots.size) return goals;
  const result = new Map(goals);
  for (const [id, spans] of roots) {
    const apply: ApplyGoals | undefined = goals.get(id);
    const rig = rigs.get(id);
    const carried: ApplyGoals = (instant, actor) => {
      let placed = actor;
      for (const span of spans) {
        const read = span(instant);
        if (!read.success) return { ...read, value: actor };
        if (!read.value) continue;
        const { legs, trunk, ...state } = read.value;
        placed = { ...actor, ...state };
        if (rig?.resolve && rig.skeleton && (legs?.length || trunk?.length)) {
          const base = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
          const joints = new Map(base.joints.map((joint) => [joint.bone, joint]));
          for (const joint of [...legs ?? [], ...trunk ?? []]) joints.set(joint.bone, joint);
          const pose = { ...base, joints: [...joints.values()] };
          placed = { ...placed, motion: { pose, expression: actor.motion?.expression ?? null }, bones: rig.resolve(pose) };
        }
        break;
      }
      return apply ? apply(instant, placed) : { success: true, value: placed };
    };
    result.set(id, Object.assign(carried, apply && { times: apply.times, loose: apply.loose, terms: apply.terms, check: apply.check }));
  }
  return result;
}
