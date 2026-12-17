import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { HUMAN_MEETING_LINK_COMMAND } from "./HUMAN_MEETING_LINK_COMMAND";
import type { IHumanMeetingLinkHand } from "./IHumanMeetingLinkHand";
import type { IHumanMeetingLinkKey } from "./IHumanMeetingLinkKey";
import { refineMeetingLinkHand } from "./refineMeetingLinkHand";

/** Fit and verify the wrist at the boundaries and authored interior keys. */
export function fitHumanMeetingLinkHand(
  context: IAutoMovieMotionHumanActionContext,
  hand: IHumanMeetingLinkHand,
  keys: readonly IHumanMeetingLinkKey[],
  site: number,
  assemble: ReturnType<typeof prepareAssembleHumanPosture>,
  reach: number,
  touch: number,
  end: number,
  sample?: (
    time: number,
  ) => Pick<IHumanMeetingLinkKey, "time" | "posture" | "frames"> | undefined,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionError, null> {
  const { side }: IHumanMeetingLinkHand["effector"] = hand.effector;
  const upper: number = AutoMovieCoreBoneIndex[`${side}UpperArm`];
  const lower: number = AutoMovieCoreBoneIndex[`${side}LowerArm`];
  const wrist: number = AutoMovieCoreBoneIndex[hand.bone];
  const first: IHumanMeetingLinkKey = keys[0]!;
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.inverse(first.frames[site]!.rotation),
    first.bones[wrist]!.worldRotation,
  );
  const point: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreQuaternion.rotateVector(rotation, hand.local),
    -1,
  );
  const fitted: IHumanLimbKey[] = [];
  for (const [index, { time, pose, frames, bones }] of keys.entries()) {
    const frame: IAutoMovieRigidTransform = frames[site]!;
    const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
        AutoMovieCoreRigidTransform.preparePoint(frame);
    const target: IAutoMovieVector3 = place(point);
    const distance: number = AutoMovieCoreVector3.distance(
      bones[upper]!.worldPosition,
      target,
    );
    if (distance > reach)
        return refuseHumanMotion({
          kind: "reach",
          axis: hand.axis,
          value: distance,
          feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
          reason: `the ${side} wrist exceeds its reach margin at ${time} s`,
          fix: "bring the partner's region nearer the holding arm",
        }, context.offset + time, target);
    fitted.push({
      type: index === 0 || index === keys.length - 1 ? "stop" : "pass",
      time,
      pose,
      frame,
      // The fitted hand may pivot about the held point as the partner moves.
      // Keep the opening bearing's authored wrist strict.
      ...(index > 0 || hand.kind === "grip"
        ? { retainFittedWrist: true, refineContact: true, contactTolerance: touch }
        : {}),
      goal: {
        point,
        rotation,
        ...(index > 0 || hand.kind === "grip" ? { contact: hand.local } : {}),
        bend: AutoMovieCoreRigidTransform.prepareLocalPoint(frame)(
          bones[lower]!.worldPosition,
        ),
        reach: "exact",
      },
    });
  }
  const readHand: ReturnType<typeof preparePoseBones> =
    preparePoseBones(context.body, [hand.bone]);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const maxRecenter: number = 16;
  const priorGaps: number[] = [];
  for (let attempt: number = 0;; ++attempt) {
    const prepared: IAutoMovieResult<IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionError, null> =
      prepareHumanLimbTrackResult({
        start: first.time,
        end,
        body: context.body,
        limb: `${side}Arm`,
        input: hand.input,
        keys: fitted,
        ...(sample === undefined ? {} : { pivot: hand.local }),
        command: HUMAN_MEETING_LINK_COMMAND,
        ...(context.work === undefined ? {} : { work: context.work }),
      });
    if (!prepared.success) return {
      ...prepared,
      errors: prepared.errors.map((
        error: IAutoMovieMotionError,
      ): IAutoMovieMotionError =>
        error.kind === "reach" ? { ...error, axis: hand.axis, source: error } : error),
    };
    const track: IAutoMovieMotionHumanPreparedLimb = prepared.value;
    const lay: ReturnType<typeof prepareLayPreparedLimb> =
      prepareLayPreparedLimb(context.body, { ...track, source: 0 });
    let recentered: boolean = false;
    let worst: { time: number; gap: number; point: IAutoMovieVector3 } | undefined;
    for (let index: number = 0; index < keys.length; ++index) {
      const { time, frames, posture, bones: baseBones } = keys[index]!;
      const frame: IAutoMovieRigidTransform = frames[site]!;
      const input: IAutoMovieMotionFrameSample = {
        transform: frame,
        velocity: zero,
        angularVelocity: zero,
        acceleration: zero,
      };
      const displayed: IAutoMovieResolvedBones =
        readHand(assemble(lay(time, [input], posture)).pose);
      const handBone = displayed[wrist]!;
      const surfacePoint: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(
        AutoMovieCoreRigidTransform.bone(handBone),
      )(hand.local);
      const gap: number = AutoMovieCoreVector3.distance(
        surfacePoint,
        frame.position,
      );
      if (gap <= touch) continue;
      if (worst === undefined || gap > worst.gap)
        worst = { time, gap, point: surfacePoint };
      if (fitted[index]!.refineContact && attempt < maxRecenter &&
          gap < (priorGaps[index] ?? Infinity)) {
        // When wrist ROM clamps the requested hand attitude on a wrapped grip
        // or a later walking key, recenter the wrist goal on the ROM-admitted
        // world attitude so the contact surface stays pinned to the partner's
        // region within `touch` (while keeping opening `bear` contacts strict).
        const admittedRotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.inverse(frame.rotation),
          handBone.worldRotation,
        );
        const admittedPoint: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
          AutoMovieCoreQuaternion.rotateVector(admittedRotation, hand.local),
          -1,
        );
        const target: IAutoMovieVector3 =
          AutoMovieCoreRigidTransform.preparePoint(frame)(admittedPoint);
        if (
          AutoMovieCoreVector3.distance(baseBones[upper]!.worldPosition, target) <=
          reach
        ) {
          priorGaps[index] = gap;
          const priorKey: IHumanLimbKey = fitted[index]!;
          fitted[index] = {
            ...priorKey,
            goal: {
              ...priorKey.goal,
              point: admittedPoint,
              rotation: admittedRotation,
            },
          };
          recentered = true;
        }
      }
    }
    if (worst === undefined) {
      if (sample === undefined) return prepared;
      return withContactWarnings(
        refineMeetingLinkHand(
          context,
          hand,
          site,
          assemble,
          track,
          keys,
          sample,
          reach,
          touch,
          maxRecenter,
        ),
        prepared,
      );
    }
    if (!recentered)
      return withContactWarnings(refuseHumanMotion({
        kind: "reach",
        axis: hand.axis,
        value: worst.gap,
        feasible: { kind: "range", minimum: 0, maximum: touch, unit: "m" },
        reason: `the displayed ${side} hand misses the partner's region by ${worst.gap} m at ${worst.time} s`,
        fix: "move the receiving region or turn the holding hand at entry",
      }, context.offset + worst.time, worst.point), prepared);
  }
}
