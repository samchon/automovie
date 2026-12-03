import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { prepareHumanReachTrajectoryArm } from "../../compose/internal/humanReachTrajectoryArm";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareAssembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { prepareFitHumanLimb } from "../../posture/internal/fitHumanLimb";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

type Joints = IAutoMovieMotionHumanPosture["joints"];

/**
 * Fit the open palm once and carry the arm and its fingers on one out-and-back path.
 *
 * The transport uses the displayed entry's angles, including the fingers. The
 * opposite arm stays posed throughout. Clearance keys reuse the shoulder and
 * elbow corrections of HumanArmClearance with the digits at each key's aperture.
 * The return retraces the same keys, so it never carries a flat hand back against
 * the thigh as the arm arrives at its original position.
 */
export function prepareHandshakeOffer(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "ready" | "relax" | "end">,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPreparedPart {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const ready: number = phases.time("ready");
  const relax: number = phases.time("relax");
  const end: number = phases.end;
  if (ready <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "ready",
      value: ready,
      reason: "the handshake offer has no time to reach its palm goal",
      fix: "give the offer a positive approach duration",
    });

  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const angles: ReturnType<typeof AutoMovieMotionHumanReach.prepareAngles> =
    AutoMovieMotionHumanReach.prepareAngles(side);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const flat: IAutoMovieMotionHumanPosture = {
    ...entry,
    joints: { ...entry.joints, ...HumanHandShape(side, "flat") },
  };
  const goal: IAutoMovieHumanLimbGoal = prepareHumanReachTrajectoryArm(context, {
    side,
    shape: "flat",
    goal: {
      effector: { type: "hand", side, surface: "palm" },
      target: { type: "world", transform: frame },
      align: "frame",
      track: "frozen",
    },
    opening: ready,
    contact: ready,
    back: 0,
    uses: [],
    variations: [],
  })(flat, ready);
  const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    `${side}Arm`,
  );
  context.work?.({
    kind: "fit",
    operation: "fitHumanLimb",
    command: "AutoMovieMotionHumanExchange.handshake",
  });
  const offer: IAutoMoviePose = fit(
    assemble(flat).pose,
    { ...goal, reach: "exact" },
    [side === "left" ? "right" : "left"],
  ).pose;
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HumanHand.frameBones(body, side, "palm"),
  );
  const palm: ReturnType<typeof HumanHand.preparePoint> =
    HumanHand.preparePoint(body, side, "palm", "flat");
  const gap: number = AutoMovieEngineVector3.distance(palm(bones(offer)), frame.position);
  if (gap > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "palm",
      value: gap,
      feasible: { kind: "range", minimum: 0, maximum: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
      reason: `${context.subject}'s ${side} palm misses the offer at ${ready} s by ${gap} m`,
      fix: "stage the partner within reach of the open palm",
    });

  const from: Joints = armJoints(side, angles(context.entry.pose));
  const atPalm: Joints = armJoints(side, angles(offer));
  const blend: ReturnType<typeof AutoMovieMotionHumanHand.prepareBlend> =
    AutoMovieMotionHumanHand.prepareBlend(from, atPalm);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const clear: ReturnType<ReturnType<typeof HumanArmClearance.prepareCleared>> =
    HumanArmClearance.prepareCleared(body, side)(0);
  const transit: readonly IOfferKey[] = [0.25, 0.5, 0.75].map(
    (ratio: number): IOfferKey => {
      const pose: IAutoMoviePose = assemble({
        ...entry,
        joints: { ...entry.joints, ...blend(share(ratio)) },
      }).pose;
      const arm: IAutoMovieMotionHumanArmAngles.IAngles = angles(pose);
      return {
        time: ratio * ready,
        type: "pass",
        joints: armJoints(side, { ...arm, ...clear(pose, arm) }),
      };
    },
  );
  const keys: readonly IOfferKey[] = [
    { time: 0, type: "stop", joints: from },
    ...transit,
    { time: ready, type: "stop", joints: atPalm },
    ...(relax > ready
      ? [{ time: relax, type: "stop" as const, joints: atPalm }]
      : []),
    ...[...transit].reverse().map(
      (key: IOfferKey): IOfferKey => ({ ...key, time: end - key.time }),
    ),
    { time: end, type: "stop", joints: from },
  ];
  return prepareHumanPart({
    tracks: (Object.keys(atPalm) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          start: 0,
          end,
          bone,
          blend: "replace",
          angles: keys.map(
            ({ time, type, joints }: IOfferKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const [x, y, z] = joints[bone] ?? [0, 0, 0];
              return { type, time, value: { x, y, z } };
            },
          ),
        }),
    ),
  });
}

/** The offering side's shoulder, elbow, wrist and digits. */
function armJoints(
  side: AutoMovieHumanSide,
  arm: IAutoMovieMotionHumanArmAngles.IAngles,
): Joints {
  return {
    [`${side}UpperArm`]: arm.upper,
    [`${side}LowerArm`]: arm.lower,
    [`${side}Hand`]: arm.hand,
    ...arm.fingers,
  };
}

interface IOfferKey {
  time: number;
  type: "stop" | "pass";
  joints: Joints;
}
