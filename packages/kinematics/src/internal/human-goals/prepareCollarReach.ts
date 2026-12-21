import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { solveArmSwivelConstraint } from "./solveArmSwivelConstraint";

/** Prefer the entered shoulder girdle, then recruit clavicle elevation,
 * depression, protraction or retraction coupled with arm swivel via projected
 * LM only when a fixed arm goal cannot be reached from the entered base alone.
 */
export function prepareCollarReach(
  context: IGoalContext, track: IGoalTrack, side: AutoMovieHumanSide, arrival: number, release: number,
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action } = track;
  const instant = { filmSecond: arrival };
  const actor = context.base(performer, instant);
  const rig = context.rigs.get(performer);
  const resolve = rig?.resolve;
  const collar = `${side}Shoulder` as const;
  const joint = rig?.skeleton?.bones.find((item) => item.bone === collar);
  const range = joint?.constraint ?? Range[collar];
  if (!actor?.bones || !resolve || !rig?.skeleton || !joint || !range?.flexion || !range.abduction)
    return motionFailure("motion.reach", "reference", side, "a shoulder girdle and a measured arm",
      "The clavicle-assisted reach needs a complete arm.", [action, side],
      { termination: "missingEvidence", witness: { filmSecond: arrival, task: `collarReach:${side}` } });
  const target = track.at(instant, actor);
  if (!target.success) return { ...target, value: null };
  if (!target.value) return motionFailure("motion.reach", "reference", performer, "a reachable arm goal",
    "The reach has no target at arrival.", [action, side],
    { termination: "missingEvidence", witness: { filmSecond: arrival, task: `collarReach:${side}` } });
  const goal = target.value;
  const skeletonId = rig.skeleton.id;
  const basePose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
  const { flexion, abduction } = range;
  const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
  const wristFrame = {
    position: goal.point,
    rotation: goal.rotation ?? Q.identity(),
  };

  const solved = solveArmSwivelConstraint({
    rig,
    row: {
      performer,
      action,
      program: action,
      occurrence: { root: action, path: [], iterations: [] },
      role: null,
      overlay: null,
      entry: track.start,
      interval: { start: track.start, end: track.end },
      entryBase: "standing",
      exitBase: "standing",
      defaults: [],
      variations: [],
      requested: undefined,
      decisive: arrival,
      events: [],
      instants: [],
    },
    side,
    keys: [{
      instant,
      owner: actor,
      wrist: () => ({ success: true, value: wristFrame }),
      contact: goal.contact,
      limits: goal.limits,
    }],
    extra: {
      seed: [0, 0],
      project: ([protract, lift]) => [
        clamp(protract!, flexion.min, flexion.max),
        clamp(lift!, abduction.min, abduction.max),
      ],
      applyPose: (owner, [protract, lift]) => {
        const pose = owner.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
        if (Math.abs(protract!) <= Film.FILM_REFINEMENT_ANGLE && Math.abs(lift!) <= Film.FILM_REFINEMENT_ANGLE && owner.bones) {
          return { pose, bones: owner.bones };
        }
        const adjusted = {
          ...pose,
          joints: [
            ...pose.joints.filter((item) => item.bone !== collar),
            { bone: collar, flexion: protract!, abduction: lift!, twist: 0 },
          ],
        };
        return { pose: adjusted, bones: resolve(adjusted) };
      },
    },
  });
  if (!solved.success) return solved;

  const chain = new Set<string>([collar, `${side}UpperArm`, `${side}LowerArm`, `${side}Hand`]);
  const held = solved.value.keyPoses[0]!.pose.joints.filter((item) => chain.has(item.bone));
  const handIndex = Index[`${side}Hand`];
  return { success: true, value: {
    ...track, bearing: true,
    freeArm: { arrival, release, collar: true, base: (time) => context.base(performer, time) },
    at(time, owner) {
      if (time.filmSecond < arrival || time.filmSecond > release) return track.at(time, owner);
      const base = owner.motion?.pose ?? basePose;
      const placed = { ...base, joints: [...base.joints.filter((item) => !chain.has(item.bone)), ...held] };
      const resolvedBones = resolve(placed);
      const handBone = resolvedBones[handIndex];
      const wristPos = handBone ? Rigid.preparePoint(owner.root)(handBone.worldPosition) : goal.point;
      const bend = solved.value.poleAt({ root: owner.root, bones: resolvedBones }, wristPos) ?? goal.bend;
      return { success: true, value: { ...goal, bend, fitted: { pose: placed, bones: resolvedBones } } };
    },
  } };
}
