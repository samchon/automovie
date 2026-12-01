import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanHandGoal } from "../../posture/internal/HumanHandTarget";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { humanCarriedCouplingPoseKey } from "./humanCarriedCouplingPoseKey";

/*
 * Prepare the fixed carried key and actual clinging palm geometry. Each
 * request supplies its current bearer frames.
 */
export function prepareHumanCarriedCouplingPosePosture(
  body: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  row: IAutoMovieMotionHumanCarried.IRow,
): (
  bearers: Readonly<
    Record<string, IAutoMovieMotionHumanCarriedCouplingPose.IBearer>
  >,
) => IAutoMovieMotionHumanPosture {
  const keyPose: IAutoMovieMotionHumanPosture = humanCarriedCouplingPoseKey(
    row,
    coupling.key.legs,
  );
  const grips: ICling[] = [];
  const fingers: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const contact of coupling.contacts) {
    if (contact.kind !== "grip") continue;
    const side: AutoMovieHumanSide =
      contact.part === "leftHand" ? "left" : "right";
    grips.push({
      contact,
      side,
      palm: prepareHumanHandGoal(body, side, {
        shape: "flat",
        bend: row.straddles === true ? "raised" : "hang",
      }),
    });
    Object.assign(fingers, HumanHandShape(side, "flat"));
  }
  const keyed: IAutoMovieMotionHumanPosture = {
    ...keyPose,
    joints: { ...keyPose.joints, ...fingers },
  };
  const keyTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    coupling.key.rotation,
    AutoMovieEngineQuaternion.inverse(humanPostureHeading(keyed)),
  );
  return (
    bearers: Readonly<
      Record<string, IAutoMovieMotionHumanCarriedCouplingPose.IBearer>
    >,
  ): IAutoMovieMotionHumanPosture =>
    placedPosture(coupling, bearers, keyed, keyTurn, grips);
}

function placedPosture(
  coupling: IAutoMovieMotionCoupling,
  bearers: Readonly<
    Record<string, IAutoMovieMotionHumanCarriedCouplingPose.IBearer>
  >,
  keyed: IAutoMovieMotionHumanPosture,
  keyTurn: IAutoMovieQuaternion,
  grips: readonly ICling[],
): IAutoMovieMotionHumanPosture {
  function of(role: string): IAutoMovieMotionHumanCarriedCouplingPose.IBearer {
    const found: IAutoMovieMotionHumanCarriedCouplingPose.IBearer | undefined =
      bearers[role];
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: role,
        reason: `the carry's ${role} is not given`,
        fix: "name every bearer of the carry",
      });
    return found;
  }
  const anchored: IAutoMovieResolvedBone | undefined = of(coupling.bearer)
    .bones[AutoMovieEngineBoneIndex[coupling.anchor]];
  if (anchored === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: coupling.anchor,
      reason: `the bearer's rig has no ${coupling.anchor} to carry the borne body by`,
      fix: "carry on a body of the canonical humanoid rig",
    });

  // The borne root frame: the anchor's displayed frame composed with the
  // key frame.
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    anchored.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      anchored.worldRotation,
      coupling.key.position,
    ),
  );
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(anchored.worldRotation, keyTurn),
  );
  const placed: IAutoMovieMotionHumanPosture = {
    ...keyed,
    root,
    joints: { ...keyed.joints },
  };
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  if (grips.length !== 0) {
    const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(turn);
    for (const { contact, side, palm } of grips) {
      const bearer: IAutoMovieMotionHumanCarriedCouplingPose.IBearer = of(
        contact.on.role,
      );
      const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
        bearer.body.surfaces.regions[contact.on.region];
      const bone: IAutoMovieResolvedBone =
        bearer.bones[AutoMovieEngineBoneIndex[surface.bone]]!;
      const at: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
          surface,
          bone,
        );
      const goal: IAutoMovieHumanLimbGoal = palm(placed, {
        point: AutoMovieEngineVector3.add(
          root,
          AutoMovieEngineQuaternion.rotateVector(
            back,
            AutoMovieEngineVector3.subtract(at.point, root),
          ),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(back, at.normal),
      });
      limbs[`${side}Arm`] = goal;
    }
  }
  return { ...placed, limbs, rotation: { about: root, turn } };
}

/*
 * The known bearers and prepared hand geometry for one carried plan.
 */

interface ICling {
  contact: IAutoMovieMotionCoupling.IContact;
  side: AutoMovieHumanSide;
  palm: ReturnType<typeof prepareHumanHandGoal>;
}
