import type {
  IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity, IAutoMovieHumanParts,
} from "@automovie/interface";

import { floorHumanChin } from "../../profile-loft/face/floorHumanChin";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "../../profile-loft/limb/prepareHumanBodyDrawing";
import { prepareHumanSections } from "../../profile-loft/limb/prepareHumanSections";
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
  const leg = draw.foot(left, joints, forms?.left).leg;
  const mirror = reflectHumanJoints(joints) ?? (forms?.right ? joints : null);
  const other = forms?.right ?? forms?.left;
  const right = mirror && draw.foot(draw.leg(trunk, mirror, notes, other), mirror, other).leg;
  return { trunk: draw.torso(trunk, left), leg, ...(right && { "leg.right": right }) };
}
