import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanCarriedWristCircle } from "./HumanCarriedWristCircle";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { fitHumanLimb } from "../../posture/internal/fitHumanLimb";
import { prepareHumanHandGoal } from "../../posture/internal/HumanHandTarget";
import { prepareHumanHandMovingTarget } from "../../posture/internal/HumanHandTarget";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * Choose a supporting hand's tangent at its held point in the bearer's anchor.
 * The nominal tangent is kept when the displayed fingers clear the borne body.
 */
export function humanCarriedGrip(
  body: IAutoMovieMotionHumanBody,
  stance: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  anchor: AutoMovieHumanoidBone,
  grip: IAutoMovieMotionHumanCarriedCouplingPose.IGrip,
  hold: IAutoMovieMotionHumanCarried.IHold,
  freeOther: boolean,
): IAutoMovieVector3 | undefined {
  const joints: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    hold.shape ?? "relaxed",
  );
  const source: IAutoMoviePose = resolveHumanPosture(
    body,
    hold.shape === undefined
      ? stance
      : { ...stance, joints: { ...stance.joints, ...joints } },
  ).pose;
  // Playback treats an unassigned opposite arm as already placed.
  const placed: readonly AutoMovieHumanSide[] = freeOther
    ? [side === "left" ? "right" : "left"]
    : [];
  const shoulder: AutoMovieHumanoidBone = `${side}UpperArm`;
  const anchors: IAutoMovieResolvedBones =
    poseBones(body, source, [anchor, shoulder]);
  const frame: IAutoMovieResolvedBone = anchors[AutoMovieEngineBoneIndex[anchor]]!;
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.worldRotation,
  );
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, grip.point),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.worldRotation,
    grip.normal,
  );
  const place: IAutoMovieMotionHumanCarriedCouplingPose.IHold = {
    point,
    normal,
  };
  const palm: ReturnType<typeof prepareHumanHandGoal> =
    prepareHumanHandGoal(body, side, {
      bend: grip.forward === undefined ? "hang" : "front",
      shape: hold.shape,
    });
  function transform(
    part: IAutoMovieMotionHumanColliders.IPlaced,
  ): IAutoMovieMotionHumanColliders.IPlaced {
    return {
      ...part,
      pose: {
        position: AutoMovieEngineVector3.add(
          frame.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            frame.worldRotation,
            part.pose.position,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            frame.worldRotation,
            part.pose.rotation,
          ),
        ),
      },
    };
  }
  const clear: IAutoMovieMotionHumanColliders.IPlaced[] =
    grip.clearance.clear.map(transform);
  const rests: IAutoMovieMotionHumanColliders.IPlaced[] =
    grip.clearance.rests.map(transform);
  const distances: AutoMovieEnginePhysics.ISegmentDistance[] = [...clear, ...rests].flatMap(
    (part: IAutoMovieMotionHumanColliders.IPlaced): AutoMovieEnginePhysics.ISegmentDistance[] =>
      part.shapes.map(
        (shape: IAutoMoviePhysicalShape): AutoMovieEnginePhysics.ISegmentDistance =>
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
            part.pose,
            shape,
          ),
      ),
  );
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const digits: AutoMovieHumanoidBone[] = (Object.keys(joints) as AutoMovieHumanoidBone[]).filter(
(value: AutoMovieHumanoidBone, at: number, list: readonly AutoMovieHumanoidBone[]): boolean => list.indexOf(value) === at,
);
  if (!digits.includes(hand)) digits.push(hand);
  const read: IHumanPoseBones = preparePoseBones(
    body,
    digits,
  );
  const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"]["palmLeft"] =
    body.surfaces.regions[side === "left" ? "palmLeft" : "palmRight"];
  const preferred: IAutoMovieVector3 | undefined =
    grip.forward === undefined
      ? undefined
      : AutoMovieEngineQuaternion.rotateVector(
          frame.worldRotation,
          grip.forward,
        );
  let tangent: IAutoMovieVector3 | undefined;
  let radius: number = 0;
  function error(forward?: IAutoMovieVector3): number {
    const goal: IAutoMovieHumanLimbGoal = {
      ...palm(stance, place, forward),
      clear,
      rests,
    };
    const bones: IAutoMovieResolvedBones =
      read(fitHumanLimb(body, source, `${side}Arm`, goal, placed).pose);
    const wrist: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[hand]]!;
    const met: IAutoMovieVector3 =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
        surface,
        wrist,
      );
    const miss: number = AutoMovieEngineVector3.distance(met, point);
    let violation: number = miss > AutoMovieEngineFilmTolerance.SELF ? miss : 0;
    if (tangent === undefined)
      tangent = AutoMovieEngineQuaternion.rotateVector(
        goal.rotation!,
        surface.forward!,
      );
    for (const [name, bone] of bones) {
      if (name === hand) continue;
      radius = Math.max(
        radius,
        AutoMovieEngineVector3.distance(met, bone.worldPosition),
      );
      for (const distance of distances)
        violation = Math.max(
          violation,
          -distance(bone.worldPosition, bone.worldPosition),
        );
    }
    // A tilted palm can touch at its centre while its edge cuts the skin.
    // The normal chord bounds the displacement of a point at the hand radius.
    const actual: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      wrist.worldRotation,
      surface.normal,
    );
    return Math.max(
      violation,
      radius *
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.add(actual, normal),
        ),
    );
  }
  let best: number = error(preferred);
  if (
    best <= AutoMovieEngineFilmTolerance.SELF ||
    tangent === undefined ||
    radius === 0
  )
    return grip.forward;
  let chosen: IAutoMovieVector3 | undefined = grip.forward;
  if (preferred === undefined) {
    const wrist: ReturnType<
      ReturnType<typeof prepareHumanHandMovingTarget>["wrist"]
    > = prepareHumanHandMovingTarget(body, side, { shape: hold.shape }).wrist(
      stance,
      place,
    );
    const shoulderPoint: IAutoMovieVector3 =
      anchors[AutoMovieEngineBoneIndex[shoulder]]!.worldPosition;
    if (
      AutoMovieEngineVector3.distance(wrist.point, shoulderPoint) >
      body.measure.upperArm + body.measure.forearm
    ) {
      const circle: ReturnType<typeof humanCarriedWristCircle> =
        humanCarriedWristCircle(point, normal, wrist.point, shoulderPoint);
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.fromAxisAngle(normal, circle.degrees),
        tangent,
      );
      const violation: number = error(forward);
      if (violation < best) {
        chosen = AutoMovieEngineQuaternion.rotateVector(back, forward);
        best = violation;
        if (best <= AutoMovieEngineFilmTolerance.SELF) return chosen;
      }
    }
  }
  // Adjacent sampled rotations displace even the farthest digit by at most one contact skin.
  const intervals: number = Math.ceil(
    Math.PI /
      Math.asin(Math.min(1, AutoMovieEngineFilmTolerance.SELF / (2 * radius))),
  );
  for (let step: number = 1; step <= Math.ceil(intervals / 2); ++step)
    for (const sign of [-1, 1]) {
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.fromAxisAngle(
          normal,
          (sign * step * 360) / intervals,
        ),
        tangent,
      );
      const violation: number = error(forward);
      if (violation >= best) continue;
      best = violation;
      chosen = AutoMovieEngineQuaternion.rotateVector(back, forward);
      if (best <= AutoMovieEngineFilmTolerance.SELF) return chosen;
    }
  return chosen;
}

