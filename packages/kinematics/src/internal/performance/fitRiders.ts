import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { RideRoot } from "../human-ride/RideRoot";
import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "./retainedRigs";

/** Shift the base before fitting limbs, retaining the leg pose that reached both pegs. */
export function fitRiders(
  roots: ReadonlyMap<string, readonly RideRoot[]>,
  rigs: Rigs,
  fitted: ReadonlyMap<string, ApplyGoals>,
): ReadonlyMap<string, ApplyGoals> {
  if (!roots.size) return fitted;
  const result = new Map(fitted);
  for (const [id, spans] of roots) {
    const solve = fitted.get(id);
    const rig = rigs.get(id);
    const carried = (instant: Reader.IInstant, actor: Reader.ISubject):
      IAutoMovieResult<Reader.ISubject, IAutoMovieCompilerFinding, Reader.ISubject> => {
      let placed: Reader.ISubject = actor;
      for (const span of spans) {
        const read = span(instant);
        if (!read.success) return { ...read, value: actor };
        if (!read.value) continue;
        if (placed !== actor) return { ...motionFailure("motion.ride", "conflict", id,
          "one carrier", "Two rides control the same root."), value: actor };
        const { legs, trunk, ...state } = read.value;
        placed = { ...actor, ...state };
        if (!legs?.length && !trunk?.length) continue;
        if (!rig?.resolve || !rig.skeleton || (legs?.length && actor.limbs.some((item) => item.limb.endsWith("Leg"))))
          return { ...motionFailure("motion.ride", "conflict", id, "independent mounted legs",
            "The transferred pose conflicts with another leg goal."), value: actor };
        const base = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
        const joints = new Map(base.joints.map((joint) => [joint.bone, joint]));
        if (legs) for (const joint of legs) joints.set(joint.bone, joint);
        if (trunk) for (const joint of trunk) joints.set(joint.bone, joint);
        const pose = { ...base, joints: [...joints.values()] };
        placed = { ...placed, motion: { pose, expression: actor.motion?.expression ?? null }, bones: rig.resolve(pose) };
      }
      return solve ? solve(instant, placed) : { success: true, value: placed };
    };
    result.set(id, Object.assign(carried, solve && { times: solve.times, loose: solve.loose, check: solve.check }));
  }
  return result;
}
