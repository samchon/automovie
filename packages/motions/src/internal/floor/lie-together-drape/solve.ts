import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, AutoMovieHumanSide, IAutoMovieResolvedBones, AutoMovieHumanoidRegion, IAutoMovieMotionHumanStrikingBody, IAutoMovieMotionHumanColliders, IAutoMovieVector3, IAutoMovieHumanLimbGoal } from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../../arm-targeting/prepareHumanArmTargetGoal";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { humanAuditModelSegments } from "../../collider-audit/humanAuditModelSegments";
import { prepareAlignHumanHandSurface } from "../../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanCollidersCast } from "../../collider-distance/prepareHumanCollidersCast";
import { prepareStrikingRegion } from "../../striking-body/prepareStrikingRegion";
import { prepareTouchPartnerRest } from "../../partner-contact/prepareTouchPartnerRest";

import type { IDrape as ILieTogetherDrapeDrape } from "./IDrape";
import { REST } from "./REST";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/*
 * The spooning body's free arm draped over its partner. The arm a spooning body
 * does not lie on otherwise hangs from its upper shoulder into the partner it
 * lies behind (its fingers met the partner's forearm 22 mm deep); here it is
 * laid, as an embrace's arms are (`embraceFromBehind`), as a declared rest: the
 * palm flat on the partner's upper arm on the side away from the floor, found
 * on the partner's own colliders by a ray in along the region's normal, the
 * fingers toward the partner's front, over the flank. The goal carries the
 * partner's every segment the audit reads (`humanAuditModelSegments`), the
 * upper arm's segment and its reachable neighbours as the ones the palm lies on
 * (`touchHoldRests`), the rest as ones the arm keeps clear of, and the arm is
 * planned as one admitted trajectory from its entry angles onto the rest
 * (`trajectoryArmGoal`), never fitted afresh each second.
 */

/**
 * The free arm's rest on a partner lying on the same side.
 * Parameter body: The spooning body.
 * Parameter settled: The body settled against the partner, its arm free.
 * Parameter side: The free arm, the one away from the floor.
 * Parameter partner: The partner's body.
 * Parameter bones: The partner's bones at the plan's start.
 * Returns: The rest.
 */
export function solve(
  body: IAutoMovieMotionHumanBody,
  settled: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  partner: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
): ILieTogetherDrapeDrape {
  function region(
    name: AutoMovieHumanoidRegion,
  ): IAutoMovieMotionHumanStrikingBody.IRegionResult {
    return prepareStrikingRegion(partner, name)(bones);
  }
  // The partner's upper arm away from the floor.
  const upperLeft: IAutoMovieMotionHumanStrikingBody.IRegionResult =
    region("upperArmLeft");
  const upperRight: IAutoMovieMotionHumanStrikingBody.IRegionResult =
    region("upperArmRight");
  const top: AutoMovieHumanoidRegion =
    upperLeft.point.y >= upperRight.point.y
      ? "upperArmLeft"
      : "upperArmRight";
  const on: IAutoMovieMotionHumanStrikingBody.IRegionResult =
    top === "upperArmLeft" ? upperLeft : upperRight;
  const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
    prepareHumanCollidersCast(partner)(bones)(
      AutoMovieEngineVector3.addScaled(
        on.point,
        on.normal,
        partner.measure.chestDepth,
      ),
      AutoMovieEngineVector3.scale(on.normal, -1),
      2 * partner.measure.chestDepth,
    );
  const normal: IAutoMovieVector3 = hit?.normal ?? on.normal;
  // The fingers toward the partner's front, in the palm's plane.
  const front: IAutoMovieVector3 = region("sternum").normal;
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      front,
      normal,
      -AutoMovieEngineVector3.dot(front, normal),
    ),
  );
  const rest = prepareTouchPartnerRest(
    partner,
    humanAuditModelSegments(partner),
    top,
    body.measure.hand,
  )(bones);
  const goal: IAutoMovieHumanLimbGoal = prepareHumanArmTargetGoal(body, side)({
    surface: "palm",
    shape: "flat",
    point: AutoMovieEngineVector3.addScaled(
      hit?.point ?? on.point,
      normal,
      REST,
    ),
    rotation: prepareAlignHumanHandSurface(
      humanHandPrepareOffset(body, side, "palm", "flat")(),
    )({
      normal: AutoMovieEngineVector3.scale(normal, -1),
      forward,
    }),
    bend: AutoMovieMotionHumanBend.prepareHang(body, side, 0.2)(settled),
  });
  return {
    side,
    limb: `${side}Arm`,
    part: side === "left" ? "leftHand" : "rightHand",
    palm: side === "left" ? "palmLeft" : "palmRight",
    region: top,
    fingers: HumanHandShape(side, "flat"),
    goal: { ...goal, ...rest() },
  };
}
