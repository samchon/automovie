import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";

/** Prefer the entered shoulder girdle, then recruit clavicle elevation,
 * depression, protraction or retraction only when a fixed arm goal cannot be
 * reached from the entered base alone.
 */
export function prepareCollarReach(
  context: IGoalContext, track: IGoalTrack, side: AutoMovieHumanSide, arrival: number, release: number,
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action, limb } = track;
  const instant = { filmSecond: arrival };
  const actor = context.base(performer, instant);
  const rig = context.rigs.get(performer);
  const resolve = rig?.resolve;
  const fit = rig && prepareLimbFit(rig, limb);
  const collar = `${side}Shoulder` as const;
  const joint = rig?.skeleton?.bones.find((item) => item.bone === collar);
  const range = joint?.constraint ?? Range[collar];
  if (!actor?.bones || !resolve || !rig?.skeleton || !fit || !joint || !range?.flexion || !range.abduction)
    return motionFailure("motion.reach", "reference", side, "a shoulder girdle and a measured arm",
      "The clavicle-assisted reach needs a complete arm.", [action, side]);
  const target = track.at(instant, actor);
  if (!target.success) return { ...target, value: null };
  if (!target.value) return motionFailure("motion.reach", "reference", performer, "a reachable arm goal",
    "The reach has no target at arrival.", [action, side]);
  const goal = target.value;
  const pose = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
  let result = fit(actor.root, pose, actor.bones, goal, action);
  if (!result.success) {
    const joints = pose.joints.filter((item) => item.bone !== collar);
    const { flexion, abduction } = range;
    const vertical = [0, abduction.min / 2, abduction.min, abduction.max / 2, abduction.max];
    const horizontal = [0, flexion.max / 2, flexion.max, flexion.min / 2, flexion.min];
    search: for (const lift of vertical)
      for (const protract of horizontal) {
        if (lift === 0 && protract === 0) continue;
        const adjusted = { ...pose, joints: [...joints, { bone: collar, flexion: protract, abduction: lift, twist: 0 }] };
        result = fit(actor.root, adjusted, resolve(adjusted), goal, action);
        if (result.success) break search;
      }
  }
  if (!result.success) return motionFailure("motion.reach", "reach", performer,
    "a reachable arm goal with clavicle assist", "The target exceeds arm and shoulder girdle range.", [action, side]);
  const chain = new Set<string>([collar, `${side}UpperArm`, `${side}LowerArm`, `${side}Hand`]);
  const held = result.value.pose.joints.filter((item) => chain.has(item.bone));
  return { success: true, value: {
    ...track, bearing: true,
    freeArm: { arrival, release, collar: true, base: (time) => context.base(performer, time) },
    at(time, owner) {
      if (time.filmSecond < arrival || time.filmSecond > release) return track.at(time, owner);
      const base = owner.motion?.pose ?? pose;
      const placed = { ...base, joints: [...base.joints.filter((item) => !chain.has(item.bone)), ...held] };
      return { success: true, value: { ...goal, fitted: { pose: placed, bones: resolve(placed) } } };
    },
  } };
}
