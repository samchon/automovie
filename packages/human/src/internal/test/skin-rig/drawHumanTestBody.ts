import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import type { IHumanSkinForms } from "../../profile-loft/IHumanSkinForms";
import { floorHumanChin } from "../../profile-loft/face/floorHumanChin";
import type { IHumanLimbTube } from "../../profile-loft/limb/IHumanLimbTube";
import type { IHumanTrunk } from "../../profile-loft/limb/IHumanTrunk";
import { joinHumanShoulders } from "../../profile-loft/limb/joinHumanShoulders";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "../../profile-loft/limb/prepareHumanBodyDrawing";
import { selectHumanLimbs } from "../../profile-loft/limb/selectHumanLimbs";
import { sketchHumanBody } from "../../profile-loft/limb/sketchHumanBody";
import { readHumanJoint } from "../../profile-loft/readHumanJoint";
import { reflectHumanJoints } from "../../profile-loft/reflectHumanJoints";
import type { IHumanTestBody } from "./IHumanTestBody";

type Forms = Pick<IHumanSkinForms, "leg">;
type Part = "arm" | "leg" | "limbs";
type WithFoot = IHumanTestBody & { readonly sole: IHumanLimbTube };

/** Draw just the parts under study. A hip tape can cross both legs. */
export function drawHumanTestBody(params: IAutoMovieHumanParameters, forms: Forms | undefined, part: "leg" | "limbs", base?: IHumanTrunk): WithFoot;
export function drawHumanTestBody(params: IAutoMovieHumanParameters, forms?: Forms, part?: Part, base?: IHumanTrunk): IHumanTestBody;
export function drawHumanTestBody(params: IAutoMovieHumanParameters, forms?: Forms, part?: Part, base?: IHumanTrunk): IHumanTestBody | WithFoot {
  const joints: IHumanTestBody["joints"] = humanCanonicalJointsOf(params);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const lay = () => layHumanTrunk(joints, body, notes, undefined, floorHumanChin(
    readHumanJoint(joints, "leftEye"), body, humanHeadAnatomyResolve(params, body),
  ));
  if (part) {
    const draw = prepareHumanBodyDrawing(body);
    const trunk = base ?? (part === "arm" ? undefined : lay());
    const lower: IAutoMovieConstructionDiagnostic[] = [];
    const leg = trunk && (part === "leg" || part === "limbs") ? draw.leg(trunk, joints, lower, forms) : undefined;
    const upper: IAutoMovieConstructionDiagnostic[] = [];
    const arm = part === "leg" ? undefined : draw.arm(joints, upper, forms, trunk?.form.shoulder);
    const hand = arm && draw.hand(arm, joints, {}, forms);
    // Without the arm the trunk ends at its own section over the chest.
    const joined = trunk && hand && joinHumanShoulders(trunk, [{ rows: hand.arm.rows, half: hand.arm.half, joints }], body);
    const seated = hand && { ...hand.arm, ...(joined && { rows: joined.arms[0]! }) };
    const foot = leg && draw.foot(leg, joints, forms);
    const mirror = trunk ? reflectHumanJoints(joints) : null;
    const rightLeg = leg && mirror && trunk && selectHumanLimbs(joints, mirror, false, forms).leg
      ? draw.leg(trunk, mirror, [], forms) : undefined;
    const right = rightLeg && draw.foot(rightLeg, mirror!, forms).leg;
    const torso = trunk && part !== "arm" ? draw.torso(joined?.trunk ?? trunk, leg, rightLeg) : undefined;
    if (trunk && torso && joined) draw.shoulders(trunk, torso.rows, joined.arms, notes);
    notes.push(...upper, ...lower, ...(hand?.told ?? []), ...(foot?.told ?? []));
    if (torso) draw.back(torso, notes);
    const sketches: IHumanTestBody["sketches"] = {
      ...(torso && { trunk: torso }), ...(hand && seated && { arm: seated, ...hand.digits }), ...(foot && { leg: foot.leg, ...foot.parts }),
      ...(right && { "leg.right": right }),
    };
    return { body, joints, sketches, notes, ...(trunk?.form.shoulder && { ridge: trunk.form.shoulder }), ...(foot && { sole: foot.sole }) };
  }
  const trunk = lay();
  const sketches: IHumanTestBody["sketches"] = sketchHumanBody(joints, body, trunk, headOf(joints), notes, undefined, forms);
  return { body, joints, sketches, notes, ...(trunk.form.shoulder && { ridge: trunk.form.shoulder }) };
}

/** A round tube of level sketches in place of the head, which has no part in the trunk below the neck. */
function headOf({ neck, atlas }: IHumanTestBody["joints"]): Parameters<typeof sketchHumanBody>[3] {
  const at = (share: number): AutoMovieVector3Tuple => [0, neck![1] + share * (atlas![1] - neck![1]), neck![2]];
  return {
    detail: 5, start: at(-0.1), end: at(2.7),
    rows: [0, 1, 2].map((share) => Array.from({ length: 24 }, (_, i): AutoMovieVector3Tuple => {
      const [turn, [x, y, z]]: [number, AutoMovieVector3Tuple] = [2 * Math.PI * i / 24, at(share)];
      return [x + 52 * AutoMovieGeometryMath.cos(turn), y, z + 52 * AutoMovieGeometryMath.sin(turn)];
    })),
  };
}
