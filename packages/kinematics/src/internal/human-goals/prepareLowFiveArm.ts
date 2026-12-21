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

/** Prefer the entered shoulder, then lower and protract the clavicle only
 * when the fixed palm height or turn cannot be reached from that base.
 */
export function prepareLowFiveArm(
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
    return motionFailure("motion.meeting", "reference", side, "a shoulder girdle and a measured arm",
      "The low five needs a complete arm.", [action, side]);
  const target = track.at(instant, actor);
  if (!target.success) return { ...target, value: null };
  if (!target.value) return motionFailure("motion.meeting", "reference", performer, "a contact goal",
    "The low five has no palm at arrival.", [action, side]);
  const goal = target.value;
  const pose = actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
  let result = fit(actor.root, pose, actor.bones, goal, action);
  if (!result.success) {
    const joints = pose.joints.filter((item) => item.bone !== collar);
    const { flexion, abduction } = range;
    search: for (const drop of [abduction.min / 2, abduction.min])
      for (const reach of [0, flexion.max / 2, flexion.max, flexion.min]) {
        const adjusted = { ...pose, joints: [...joints, { bone: collar, flexion: reach, abduction: drop, twist: 0 }] };
        result = fit(actor.root, adjusted, resolve(adjusted), goal, action);
        if (result.success) break search;
      }
  }
  if (!result.success) return motionFailure("motion.meeting", "reach", performer,
    "a reachable, opposed palm at hip height", "The paired low five exceeds arm or shoulder range.", [action, side]);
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
