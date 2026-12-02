import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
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
import { prepareHumanCarriedCouplingPoseKey } from "./humanCarriedCouplingPoseKey";

/*
 * Prepare the fixed carried key and actual clinging palm geometry. Each
 * request supplies its current bearer frames.
 */
export function prepareHumanCarriedCouplingPosePosture(
  body: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  row: IAutoMovieMotionHumanCarried.IRow,
): (
  bearer: IAutoMovieMotionHumanCarriedCouplingPose.IBearer,
  second?: IAutoMovieMotionHumanCarriedCouplingPose.IBearer,
) => IAutoMovieMotionHumanPosture {
  const { anchor, bearer: carrier, key } = coupling;
  const keyPose: IAutoMovieMotionHumanPosture =
    prepareHumanCarriedCouplingPoseKey(row)(key.legs);
  const clinging: readonly IAutoMovieMotionCoupling.IContact[] =
    coupling.contacts.filter(
      ({ kind }: IAutoMovieMotionCoupling.IContact): boolean => kind === "grip",
    );
  const grips: readonly ICling[] = clinging.map(
    ({ on, part }: IAutoMovieMotionCoupling.IContact): ICling => {
      const left: boolean = part === "leftHand";
      return {
        role: on.role,
        onSecond: on.role === SECOND,
        region: on.region,
        left,
        palm: prepareHumanHandGoal(body, left ? "left" : "right", {
          shape: "flat",
          bend: row.straddles === true ? "raised" : "hang",
        }),
      };
    },
  );
  const keyed: IAutoMovieMotionHumanPosture = {
    ...keyPose,
    joints: grips.reduce(
      (
        joints: IAutoMovieMotionHumanPosture["joints"],
        { left }: ICling,
      ): IAutoMovieMotionHumanPosture["joints"] => ({
        ...joints,
        ...HumanHandShape(left ? "left" : "right", "flat"),
      }),
      keyPose.joints,
    ),
  };
  const keyTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    key.rotation,
    AutoMovieEngineQuaternion.inverse(humanPostureHeading(keyed)),
  );
  const index: number = AutoMovieEngineBoneIndex[anchor];
  const carriedBySecond: boolean = carrier === SECOND;
  return (
    bearer: IAutoMovieMotionHumanCarriedCouplingPose.IBearer,
    second?: IAutoMovieMotionHumanCarriedCouplingPose.IBearer,
  ): IAutoMovieMotionHumanPosture => {
    const anchored: IAutoMovieResolvedBone | undefined = given(
      carriedBySecond ? second : bearer,
      carrier,
    ).bones[index];
    if (anchored === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: anchor,
        reason: `the bearer's rig has no ${anchor} to carry the borne body by`,
        fix: "carry on a body of the canonical humanoid rig",
      });

    // The borne root frame: the anchor's displayed frame composed with the
    // key frame.
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      anchored.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        anchored.worldRotation,
        key.position,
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
      const back: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.inverse(turn);
      for (const { role, onSecond, region, left, palm } of grips) {
        const holder: IAutoMovieMotionHumanCarriedCouplingPose.IBearer = given(
          onSecond ? second : bearer,
          role,
        );
        const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
          holder.body.surfaces.regions[region];
        const at: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
            surface,
            holder.bones[AutoMovieEngineBoneIndex[surface.bone]]!,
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
        if (left) limbs.leftArm = goal;
        else limbs.rightArm = goal;
      }
    }
    return { ...placed, limbs, rotation: { about: root, turn } };
  };
}

/*
 * The bearer of a role, refused when it is not given.
 */
function given(
  found: IAutoMovieMotionHumanCarriedCouplingPose.IBearer | undefined,
  role: string,
): IAutoMovieMotionHumanCarriedCouplingPose.IBearer {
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

/*
 * A clinging hand of one carried plan: the bearer's region it holds and its
 * prepared palm geometry.
 */
interface ICling {
  role: string;
  onSecond: boolean;
  region: AutoMovieHumanoidRegion;
  left: boolean;
  palm: ReturnType<typeof prepareHumanHandGoal>;
}

/*
 * The role of the second bearer.
 */
const SECOND: string = "second";
