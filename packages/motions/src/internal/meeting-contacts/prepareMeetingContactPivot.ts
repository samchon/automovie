import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreHingedArmSwivel,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareClampPreparedJoint } from "../prepared-track-sampling/prepareClampPreparedJoint";
import type { IHumanMeetingLinkHand } from "./IHumanMeetingLinkHand";

/**
 * Close a material point on the forearm and hand as a single distal link.
 * With hand angles and forearm twist fixed, squared reach is
 * A + B cos(flexion) + C sin(flexion). Read its coefficients in the rig's
 * own convention at zero and both quarter turns, as in a two-bone IK solve.
 * The remaining turn about the shoulder-to-contact line preserves the point
 * (Tolani, Goswami and Badler 2000, section 3.3). Search that circle only
 * when the closest turn violates the shoulder envelope or forearm clearance.
 */
export function prepareMeetingContactPivot(
  body: IAutoMovieMotionHumanBody,
  hand: IHumanMeetingLinkHand,
  touch: number,
  reach: number,
): (
  pose: IAutoMoviePose,
  bones: IAutoMovieResolvedBones,
  target: IAutoMovieVector3,
  clear: (elbow: IAutoMovieVector3, wrist: IAutoMovieVector3) => boolean,
) => IAutoMoviePose | undefined {
  const rig = body.chains[`${hand.effector.side}Arm`]!;
  const { chain } = rig;
  const upperIndex: number = AutoMovieCoreBoneIndex[chain.upper];
  const clamp = prepareClampPreparedJoint(body, chain.upper);
  const joint = body.poseResolution.joint;
  const { multiply, rotateVector, inverse } = AutoMovieCoreQuaternion;
  const { add, subtract, dot, distance } = AutoMovieCoreVector3;
  const { STEP, RESOLUTION } = AutoMovieCoreHingedArmSwivel;
  return (pose, bones, target, clear): IAutoMoviePose | undefined => {
    const shoulder = bones[upperIndex]!;
    const upper = pose.joints.find((part) => part.bone === chain.upper);
    const lower = pose.joints.find((part) => part.bone === chain.lower);
    const wrist = pose.joints.find((part) => part.bone === chain.effector);
    if (!upper || !lower || !wrist) return undefined;
    const original: IAutoMovieQuaternion = joint(upper);
    const root: IAutoMovieQuaternion = multiply(
      shoulder.worldRotation,
      inverse(original),
    );
    const goal: IAutoMovieVector3 = rotateVector(
      inverse(root),
      subtract(target, shoulder.worldPosition),
    );
    const distal: IAutoMovieVector3 = add(rig.effectorOffset, rotateVector(
      multiply(rig.effectorBaseRotation, joint(wrist)), hand.local,
    ));
    const offset = (elbow: IAutoMovieJointPose): IAutoMovieVector3 =>
      add(
        rig.lowerOffset,
        rotateVector(multiply(rig.lowerRotation, joint(elbow)), distal),
      );
    const squared = (flexion: number): number => {
      const point: IAutoMovieVector3 = offset({ ...lower, flexion });
      return dot(point, point);
    };
    const positive: number = squared(90);
    const negative: number = squared(-90);
    const a: number = (positive + negative) / 2;
    const b: number = squared(0) - a;
    const c: number = (positive - negative) / 2;
    const radius: number = Math.hypot(b, c);
    if (radius === 0) return undefined;
    const delta: number = Math.acos(
      Math.max(-1, Math.min(1, (dot(goal, goal) - a) / radius)),
    );
    const phase: number = Math.atan2(c, b);
    const previous: number = lower.flexion ?? 0;
    const branches: number[] = [phase + delta, phase - delta]
      .map((radians: number): number => {
        const degrees: number = radians * 180 / Math.PI;
        return degrees + 360 * Math.round((previous - degrees) / 360);
      })
      .sort((x, y) => Math.abs(x - previous) - Math.abs(y - previous));
    const turn = AutoMovieCoreQuaternion.prepareAxisAngle(goal);
    for (const flexion of branches) {
      const elbow = body.projection.values(
        chain.lower,
        flexion,
        null,
        lower.twist,
      );
      const point: IAutoMovieVector3 = offset(elbow);
      const aligned: IAutoMovieQuaternion = multiply(
        AutoMovieCoreMath.rotationBetween(rotateVector(original, point), goal),
        original,
      );
      if (distance(rotateVector(aligned, point), goal) > touch) continue;
      const forearm: IAutoMovieVector3 = rotateVector(
        multiply(rig.lowerRotation, joint(elbow)),
        rig.effectorOffset,
      );
      if (AutoMovieCoreVector3.length(add(rig.lowerOffset, forearm)) > reach)
        continue;
      const at = (degrees: number): IAutoMovieJointPose | undefined => {
        const candidate = clamp(
          degrees === 0 ? aligned : multiply(turn(degrees), aligned),
        );
        const rotation = joint(candidate);
        if (distance(rotateVector(rotation, point), goal) > touch)
          return undefined;
        const world = multiply(root, rotation);
        const mid = add(
          shoulder.worldPosition,
          rotateVector(world, rig.lowerOffset),
        );
        return clear(mid, add(mid, rotateVector(world, forearm)))
          ? candidate
          : undefined;
      };
      let chosen: IAutoMovieJointPose | undefined = at(0);
      for (
        let angle: number = STEP;
        chosen === undefined && angle <= 180;
        angle += STEP
      ) {
        let best: number = Infinity;
        for (const sign of [1, -1]) {
          let allowed: IAutoMovieJointPose | undefined = at(sign * angle);
          if (allowed === undefined) continue;
          let hi: number = angle;
          let lo: number = hi - STEP;
          while (hi - lo > RESOLUTION) {
            const mid: number = (lo + hi) / 2;
            const inside = at(sign * mid);
            if (inside === undefined) lo = mid;
            else {
              hi = mid;
              allowed = inside;
            }
          }
          if (hi >= best) continue;
          best = hi;
          // Leave one admitted sweep cell for interpolation where possible.
          chosen = at(sign * (hi + STEP)) ?? allowed;
        }
      }
      if (chosen !== undefined)
        return {
          ...pose,
          joints: pose.joints.map((part): IAutoMovieJointPose =>
            part === upper ? chosen : part === lower ? elbow : part),
        };
    }
    return undefined;
  };
}
