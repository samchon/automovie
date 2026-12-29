import type { IAutoMovieConstructionDiagnostic, IAutoMovieHumanExtremityDimensions } from "@automovie/interface";

import type { IHumanSkinForms } from "../../profile-loft/IHumanSkinForms";
import type { IHumanTrunk } from "../../profile-loft/limb/IHumanTrunk";
import type { prepareHumanBodyDrawing } from "../../profile-loft/limb/prepareHumanBodyDrawing";
import { selectHumanLimbs } from "../../profile-loft/limb/selectHumanLimbs";
import { reflectHumanJoints } from "../../profile-loft/reflectHumanJoints";
import type { IHumanTestBody } from "./IHumanTestBody";

type Drawing = ReturnType<typeof prepareHumanBodyDrawing>;
type Leg = ReturnType<Drawing["leg"]>;

/** Draw both sides of a partial survey even when distinct tape heights round to the same joints. */
export function drawHumanTestLegs(
  draw: Drawing, trunk: IHumanTrunk,
  joints: IHumanTestBody["joints"], body: IHumanTestBody["body"], notes: IAutoMovieConstructionDiagnostic[],
  legs?: IAutoMovieHumanExtremityDimensions["legs"], forms?: IHumanSkinForms, other: IHumanSkinForms | undefined = forms,
): {
  readonly left: Leg;
  readonly right: Leg | undefined;
  readonly second: IHumanTestBody["joints"];
  readonly separate: ReturnType<typeof selectHumanLimbs>;
} {
  const mirror = reflectHumanJoints(joints);
  const separate = selectHumanLimbs(joints, mirror, false, forms, other);
  const different = legs && (["inseam", "midpatellaHeight"] as const).some((key) =>
    (legs.left[key] ?? body[key]) !== (legs.right[key] ?? body[key]));
  const left = draw.leg(trunk, joints, notes, forms, legs?.left);
  const second = mirror ?? joints;
  const right = separate.leg || different ? draw.leg(trunk, second, [], other, legs?.right) : undefined;
  return { left, right, second, separate };
}
