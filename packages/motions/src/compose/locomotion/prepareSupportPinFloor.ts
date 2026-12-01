import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { StrikingBody } from "../../striking/internal/StrikingBody";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { prepareHumanColliderMinima } from "../../posture/internal/prepareHumanColliderMinima";
import type { ISupportPinFloor } from "./ISupportPinFloor";

/*
 * Read the pin and floor of a support interval's direct joint blend together.
 * Parameter body: The unchanged body and collider profile.
 * Parameter contact: The contact pinned by the interval's root.
 * Parameter at: The material contact's captured target or unnamed floor place,
 * world metres.
 * Returns: A reader of the blend's exact pin and floor from the same forward
 * kinematics.
 */
export function prepareSupportPinFloor(
  body: IAutoMovieMotionHumanBody,
  contact: IAutoMovieMotionHumanSupport.IContact,
  at: IAutoMovieVector3 | null,
): (
  posture: IAutoMovieMotionHumanPosture,
  projection: IAutoMovieMotionHumanPosture.Projection,
) => ISupportPinFloor {
  const target: IAutoMovieMotionHumanBodyFitTypes.ITarget =
    prepareSupportContactForm(body, false)(contact, at).target;
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...humanColliderBones(body),
    target.bone,
  ].filter(
    (
      value: AutoMovieHumanoidBone,
      at: number,
      list: readonly AutoMovieHumanoidBone[],
    ): boolean => list.indexOf(value) === at,
  );
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieResolvedBones = StrikingBody.prepareTrunk(body, requested);
  const minima: (bones: IAutoMovieResolvedBones) => number[] =
    prepareHumanColliderMinima(body);
  const offset: IAutoMovieVector3 = target.point ?? { x: 0, y: 0, z: 0 };
  return (
    posture: IAutoMovieMotionHumanPosture,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ): ISupportPinFloor => {
    const bones: IAutoMovieResolvedBones = posed(
      {
        ...posture,
        root: { ...posture.root, y: 0 },
      },
      projection,
    );
    const bone: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[target.bone]]!;
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, offset),
    );
    return {
      point: { ...point, y: point.y + posture.root.y },
      floor: -minima(bones)[0]!,
    };
  };
}
