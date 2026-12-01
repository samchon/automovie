import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { humanCollidersLowest } from "../../posture/internal/humanCollidersLowest";
import type { ISupportContactForm } from "./supportContact";

/*
 * The posture a support stance prefers over a key: its stated shape placed
 * above the key's current contact targets and root, or the entry's joints when
 * the stance states none.
 * Parameter body: The stance's fixed performer.
 * Parameter base: The action's joint-space entry.
 * Parameter stance: The stance whose preference is placed.
 * Parameter from: The key the shape is placed over.
 * Parameter place: The key's actual contact targets, world metres.
 * Returns: The placed preference.
 */
export function supportPreferredPosture(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanPosture,
  stance: IAutoMovieMotionHumanSupport.IStance,
  from: IAutoMovieMotionHumanPosture,
  place: (
    contact: IAutoMovieMotionHumanSupport.IContact,
  ) => IAutoMovieVector3 | null,
): IAutoMovieMotionHumanPosture {
  const preferred: IAutoMovieMotionHumanSupport.IStance["prefer"] =
    stance.prefer;
  if (preferred === undefined) return base;
  const shape: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: base.yaw + (stance.turn ?? 0),
    pitch: preferred.pitch,
    roll: preferred.roll,
    joints: { ...base.joints, ...body.relaxed, ...preferred.joints },
    limbs: {},
  };
  const frames: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, shape).pose,
  );
  const lowest: number = humanCollidersLowest(body, frames);
  const form: (
    contact: IAutoMovieMotionHumanSupport.IContact,
    aimed: IAutoMovieVector3 | null,
  ) => ISupportContactForm = prepareSupportContactForm(body, false);
  const anchors: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [];
  for (const contact of stance.contacts) {
    const at: IAutoMovieVector3 | null = place(contact);
    if (at !== null) anchors.push(form(contact, at).target);
  }
  const shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const target of anchors) {
    const bone: IAutoMovieResolvedBone =
      frames[AutoMovieEngineBoneIndex[target.bone]]!;
    const relative: IAutoMovieVector3 =
      target.point === undefined
        ? bone.worldPosition
        : AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              bone.worldRotation,
              target.point,
            ),
          );
    shift.x += (target.goal.x - (relative.x + from.root.x)) / anchors.length;
    if (target.goal.y > 0)
      shift.y += (target.goal.y - (relative.y + from.root.y)) / anchors.length;
    shift.z += (target.goal.z - (relative.z + from.root.z)) / anchors.length;
  }
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(from.root, shift);
  const grounded: boolean = stance.contacts.some(
    (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
      supportContactOnFloor(place(contact)),
  );
  const low: number = lowest + root.y;
  return {
    ...shape,
    root: { ...root, y: root.y - (grounded ? low : Math.min(0, low)) },
  };
}
