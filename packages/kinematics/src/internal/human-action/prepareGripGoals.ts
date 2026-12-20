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
    goals.push({
      pickup: track.pickup && rig ? preparePickup(track, rig, grip.frame, bind) : undefined,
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
        return { success: true, value: {
          point: wrist.position, rotation: wrist.rotation,
          bend: track.bend?.(instant, owner, frame) ?? Rigid.preparePoint(owner.root)(middle.worldPosition),
          reach: "exact", contact: grip.frame.position,
        } };
      },
    });
  }
  return { success: true, value: goals };
}
