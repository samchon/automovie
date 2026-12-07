import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  BEARING as HUMAN_CONTACT_WINDOW_BEARING,
} from "../../mobility-aids/crutches/human-contact-window/BEARING";
import {
  humanSupportPatchFrame,
} from "../../seeded-variation/humanSupportPatchFrame";
import {
  prepareHumanSupportPatchPoint,
} from "../../seeded-variation/prepareHumanSupportPatchPoint";
import {
  prepareHumanSupportPatch,
} from "../../support-balance-audit/prepareHumanSupportPatch";
import type { IContact } from "./IContact";

export function prepareContact(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  contact: IAutoMovieMotionHumanContactWindow,
): IContact {
  const frame: IAutoMovieHumanoidSurfaces.IFrame = humanSupportPatchFrame(
    body,
    contact,
  );
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const goal: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    prepareHumanSupportPatchPoint(body, contact);
  const left: boolean = contact.part.startsWith("left");
  const sided: boolean = left || contact.part.startsWith("right");
  const arm: boolean =
    contact.part.endsWith("Hand") || contact.part.endsWith("Arm");
  const limb: readonly AutoMovieHumanoidBone[] = !sided
    ? []
    : arm
      ? left
        ? ["leftUpperArm", "leftLowerArm", "leftHand"]
        : ["rightUpperArm", "rightLowerArm", "rightHand"]
      : window.by === "hips"
        ? left
          ? ["leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes"]
          : ["rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes"]
        : [];
  return {
    contact,
    patch: prepareHumanSupportPatch(body, contact),
    open:
      contact.end >= 1
        ? (ratio) => contact.start <= ratio
        : (ratio) => contact.start <= ratio && ratio < contact.end,
    bears:
      contact.load !== 0 &&
      (contact.load !== undefined ||
        HUMAN_CONTACT_WINDOW_BEARING.some(
          (kind: IAutoMovieMotionHumanContactWindow["kind"]): boolean =>
            kind === contact.kind,
        )),
    frame,
    limb,
    target:
      contact.part.endsWith("Foot") || contact.part.endsWith("Hand")
        ? (bones) => ({
            bone: frame.bone,
            point: frame.point,
            goal: goal(bones),
            rotation: bones[index]!.worldRotation,
          })
        : (bones) => ({
            bone: frame.bone,
            point: frame.point,
            goal: goal(bones),
          }),
  };
}
