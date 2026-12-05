import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_BALANCE_TOLERANCE } from "../../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { prepareHumanHandFingers } from "../../hand-kinematics/prepareHumanHandFingers";
import { prepareHumanPostureCorrection } from "../../walking-terrain/posture-correction/prepareHumanPostureCorrection";
import { prepareHumanTrunkPoseIncline } from "../../trunk-pose/prepareHumanTrunkPoseIncline";
import {
  prepareRangeSteppingFoot,
} from "../../locomotion/prepareRangeSteppingFoot";
import {
  prepareRangeSteppingFootPitch,
} from "../../locomotion/prepareRangeSteppingFootPitch";
import { walkLegDorsal } from "../../locomotion/walkLegDorsal";
import { prepareHumanSampledTrajectory } from "../../posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareLowerHumanPosture } from "../../body-kinematics/prepareLowerHumanPosture";
import type { IScope as IBraceBodyScope } from "./brace-body/IScope";
import type { BodyAt as BraceBodyBodyAt } from "./brace-body/BodyAt";
import type { IFoot as IBraceBodyFoot } from "./brace-body/IFoot";

/**
 * A brace's posture without its arms at a second: the root, lean
 * and legs on the set curve, balanced over the bearing feet, the rear foot
 * unloaded over the preparatory shift and flat at landing, and the
 * hands opened flat once the brace begins. Read from the plan's body, set
 * curve, feet and balance.
 * Parameter scope: What the plan's body posture is read from.
 * Returns: The posture without its arms at a second.
 */
export function prepareBraceBody(scope: IBraceBodyScope): BraceBodyBodyAt {
  const {
    body,
    end,
    yaw,
    start,
    goal,
    relaxed,
    lean,
    bearing,
    footAt,
    legsAt,
    adjust,
    window,
    swing,
    back,
  }: IBraceBodyScope = scope;
  // The posture without its arms at a second: the root, lean and legs on
  // the set curve, and the hands opened flat once the brace begins.
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rootAt: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(start, goal);
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const leftHand: ReturnType<typeof prepareHumanHandFingers> =
    prepareHumanHandFingers("left", "flat", 0);
  const rightHand: ReturnType<typeof prepareHumanHandFingers> =
    prepareHumanHandFingers("right", "flat", 0);
  const pitchOf: ReturnType<typeof prepareRangeSteppingFootPitch> =
    prepareRangeSteppingFootPitch(body, back);
  const stepped: ReturnType<typeof prepareRangeSteppingFoot> =
    prepareRangeSteppingFoot(body, back);

  // The posture on the set curve before the grounded balance.
  function rawAt(t: number): IAutoMovieMotionHumanPosture {
    const s: number = share(t / swing.end);
    const root: IAutoMovieVector3 = rootAt(s);
    const tilt: ReturnType<typeof incline> = incline(
      relaxed,
      lean * s * bearing,
    );
    const leftFoot: IBraceBodyFoot = footAt.left(t);
    const rightFoot: IBraceBodyFoot = footAt.right(t);
    const legs: IAutoMovieMotionHumanPosture["limbs"] = legsAt(root, {
      left: leftFoot.ankle,
      right: rightFoot.ankle,
    });
    if (!leftFoot.planted) legs.leftLeg = { ...legs.leftLeg!, planted: false };
    if (!rightFoot.planted)
      legs.rightLeg = { ...legs.rightLeg!, planted: false };
    return lower({
      root,
      yaw,
      pitch: tilt.pitch,
      roll: 0,
      joints: tilt.joints,
      limbs: legs,
    });
  }

  // The grounded balance, solved at its knots on that posture and read from
  // their trajectory (`prepareHumanPostureCorrection`): the step's lift and
  // landing and the set's end change its support.
  const corrected: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture =
    window === null
      ? (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
          posture
      : prepareHumanPostureCorrection(
          rawAt,
          window,
          [swing.start, swing.end],
          adjust,
          {
            root: HUMAN_BALANCE_TOLERANCE,
            angle: AutoMovieEngineRomTolerance,
            step: HUMAN_ARM_TRAJECTORY_STEP,
          },
        );
  // Unload at toe-off and bring the sole back to flat during swing, so the
  // whole sole is available at the authored set key.
  const span: number = swing.end - swing.start;
  function load(t: number): number {
    return t < swing.start ? 1 - share(t / swing.start) : 0;
  }
  // The heel pitch is solved at knots AutoKnots
  // places (Vitenti et al. 2024, arXiv:2412.13423) to the rise's angular
  // resolution (`AutoMovieEngineRomTolerance`), knots forced where the foot leaves and
  // lands, and read from their trajectory.
  const rise: (t: number) => number[] = prepareHumanSampledTrajectory({
    start: 0,
    end: swing.end,
    marks: [swing.start],
    sample: (t: number): number[] =>
      t === swing.end
        ? [0]
        : [
            (1 - share((t - swing.start) / span)) *
              pitchOf(corrected(rawAt(t), t), walkLegDorsal(load(t))),
          ],
    tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
    step: HUMAN_ARM_TRAJECTORY_STEP,
  });
  function bodyAt(t: number): IAutoMovieMotionHumanPosture {
    // The last instant of the brace is read by clamping.
    const clamped: number = Math.min(end, Math.max(0, t));
    const s: number = share(clamped / swing.end);
    let posture: IAutoMovieMotionHumanPosture = corrected(
      rawAt(clamped),
      clamped,
    );
    // The rear foot's forefoot keeps the planned trajectory while its heel
    // gives to the actual shank, at its prepared pitch.
    if (clamped > 0 && clamped < swing.end)
      posture = stepped(
        posture,
        walkLegDorsal(load(clamped)),
        rise(clamped)[0]!,
      );
    // The hands open on the set's own share: written flat at once from
    // the first instant past zero, the fingers jumped from the entry's.
    return s <= 0
      ? posture
      : {
          ...posture,
          joints: {
            ...posture.joints,
            ...leftHand(s),
            ...rightHand(s),
          },
        };
  }

  return bodyAt;
}
