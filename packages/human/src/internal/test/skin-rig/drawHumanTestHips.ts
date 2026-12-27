import type {
  IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity, IAutoMovieHumanParts,
} from "@automovie/interface";

import { floorHumanChin } from "../../profile-loft/face/floorHumanChin";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "../../profile-loft/limb/prepareHumanBodyDrawing";
import { prepareHumanSections } from "../../profile-loft/limb/prepareHumanSections";
import { selectHumanLimbs } from "../../profile-loft/limb/selectHumanLimbs";
import { reflectHumanJoints } from "../../profile-loft/reflectHumanJoints";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanTestBody } from "./IHumanTestBody";

/** The hip and its two thighs, with the registered person's floor, sections and joints. */
export function drawHumanTestHips(
  joints: IHumanTestBody["joints"], body: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  parts?: IAutoMovieHumanParts, accuracy: number = HUMAN_SKIN_ACCURACY,
): IHumanTestBody["sketches"] {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const forms = parts?.sections?.length
    ? prepareHumanSections(joints, body, undefined, parts.sections, undefined, 1000 * accuracy, notes)
    : undefined;
  const floor = floorHumanChin(joints.leftEye!, body, head);
  const trunk = layHumanTrunk(joints, body, notes, forms?.left.trunk, floor);
  const draw = prepareHumanBodyDrawing(body);
  const left = draw.leg(trunk, joints, notes, forms?.left);
  const mirror = reflectHumanJoints(joints);
  const other = forms?.right ?? forms?.left;
  const separate = selectHumanLimbs(joints, mirror, false, forms?.left, other);
  const right = separate.leg ? draw.leg(trunk, mirror ?? joints, notes, other) : undefined;
  // Include the mid-thigh reference and all 49 survey cuts, even when the
  // fold stands below the midpoint of the bone.
  const low: number = Math.min(body.glutealFurrowHeight, body.buttockHeight,
    (joints.leftUpperLeg![1] + joints.leftLowerLeg![1]) / 2);
  const leg = draw.thigh(left, low) ?? draw.foot(left, joints, forms?.left).leg;
  const second = right && (draw.thigh(right, low) ?? draw.foot(right, mirror ?? joints, other).leg);
  return { trunk: draw.torso(trunk, left, right), leg, ...(second && { "leg.right": second }) };
}
