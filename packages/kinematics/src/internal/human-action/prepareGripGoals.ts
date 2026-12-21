import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IArmTrack } from "../human-custody/IArmTrack";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "../performance/retainedRigs";
import { preparePickup } from "./preparePickup";
import { prepareArmPath } from "./prepareArmPath";
import { prepareLimbFit } from "./prepareLimbFit";

/** Invert the measured hand-to-grip transform once for each moving grip. */
export function prepareGripGoals(
  tracks: readonly IArmTrack[],
  rigs: Rigs,
  bind: typeof prepareLimbFit = prepareLimbFit,
): IAutoMovieResult<IGoalTrack[], IAutoMovieCompilerFinding, null> {
  const goals: IGoalTrack[] = [];
  for (const track of tracks) {
    const { performer, side, action, start, end } = track;
    const site = (track.site ?? "grip") + (side === "left" ? "Left" : "Right");
    const rig = rigs.get(performer);
    const grip = rig?.sites.get(site);
    if (!grip || grip.bone !== side + "Hand") return motionFailure("motion.grip", "reference", site,
      "a grip measured in the holding hand", "The requested grip has no wrist-local frame.");
    const parent = Rigid.prepareParent(grip.frame);
    const elbow = Index[side === "left" ? "leftLowerArm" : "rightLowerArm"];
    const goal: IGoalTrack = {
      pickup: track.pickup && rig ? preparePickup(track, rig, grip.frame, bind) : undefined,
      freeArm: track.freeArm,
      base: track.base,
      resolveFollow: track.resolveFollow,
      follows: track.follows && `${track.follows}Arm`,
      performer, action, start, end, transport: track.transport, limb: side === "left" ? "leftArm" : "rightArm",
      at(instant, owner) {
        const frame = track.at(instant, owner);
        if (!frame && track.station !== undefined) return motionFailure("motion.grip", "reference", track.station,
          "a live handle throughout the grip", "The carrying station disappeared.");
        if (!frame) return { success: true, value: null };
        const wrist = parent(frame);
        const middle = owner.bones?.[elbow];
        if (!middle) return motionFailure("motion.grip", "reference", site,
          "a posed elbow", "The grip has no measured bend plane.");
        const clavicle = track.collar?.(instant);
        let fitted: { pose: NonNullable<typeof owner.motion>["pose"]; bones: NonNullable<typeof owner.bones> } | undefined;
        let poleOwner = owner;
        if (clavicle && (clavicle.flexion !== 0 || clavicle.abduction !== 0) && rig?.skeleton && rig.resolve) {
          const collarBone = `${side}Shoulder` as const;
          const basePose = owner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
          const adjusted = {
            ...basePose,
            joints: [
              ...basePose.joints.filter((j) => j.bone !== collarBone),
              { bone: collarBone, flexion: clavicle.flexion, abduction: clavicle.abduction, twist: 0 },
            ],
          };
          const resolvedBones = rig.resolve(adjusted);
          fitted = { pose: adjusted, bones: resolvedBones };
          poleOwner = { ...owner, bones: resolvedBones, motion: { pose: adjusted, expression: owner.motion?.expression ?? null } };
        }
        const activeMiddle = poleOwner.bones?.[elbow] ?? middle;
        return { success: true, value: {
          point: wrist.position, rotation: wrist.rotation,
          bend: track.bend?.(instant, poleOwner, frame) ?? Rigid.preparePoint(owner.root)(activeMiddle.worldPosition),
          reach: "exact", contact: grip.frame.position,
          ...(fitted ? { fitted } : {}),
        } };
      },
    };
    const { carry } = track;
    if (carry && rig?.resolve && start <= carry.start && carry.end <= end && carry.start < carry.end) {
      if (start < carry.start) goals.push({ ...goal, end: carry.start });
      goals.push({ ...goal, start: carry.start, end: carry.end, keepPickupEnd: true,
        pickup: prepareArmPath(side, rig.resolve, carry.start, carry.end,
          carry.opening, carry.closure, grip.frame.position, false, !!carry.collar) });
      if (carry.end < end) {
        const carryBones = rig.resolve(carry.closure);
        const carryElbow = carryBones[elbow]?.worldPosition;
        goals.push(carryElbow ? {
          ...goal,
          start: carry.end,
          at(instant, owner) {
            const res = goal.at(instant, owner);
            if (!res.success || !res.value) return res;
            return { success: true, value: { ...res.value, bend: Rigid.preparePoint(owner.root)(carryElbow) } };
          },
        } : { ...goal, start: carry.end });
      }
    } else goals.push(goal);
  }
  return { success: true, value: goals };
}
