import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/AutoMovieMotionHumanArmTrajectory";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareWalkLegHeelRise } from "../locomotion/walkLeg";
import { jumpPushStanding } from "./jumpPush";
import { prepareHumanFootOffset } from "../../posture/internal/humanFootOffset";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { JUMP_PUSH_HEEL } from "./jumpPush";
import { WALK_LEG_ROCKER } from "../locomotion/walkLeg";
import type { IJumpPushPhase } from "./jumpPush";
import type { IJumpPushPush } from "./jumpPush";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/*
 * A jump push's take-off foot rocker (`jumpPush`): a foot entered on its heel
 * rocker laid flat about its heel, then its heel risen about its toes' joint by
 * the rule a walking stance rises by, read at the hip the planted leg stands
 * from, with the entry's pitch and pitch rate eased out over the rise. Read
 * from the push's body, take-off foot, its heel and ball, duration, entry pitch
 * rate and phase sampler.
 * Parameter scope: What the push builds its rocker from.
 * Returns: The rocker's pivots, contacts and pitch.
 */
export function jumpPushRocker(
  scope: IJumpPushRockerScope,
): IJumpPushRockerRocker {
  const {
    body,
    takeoff,
    heel,
    ball,
    supportHeading,
    supportPitch,
    P,
    rolling,
    sample,
    CARRY,
  }: IJumpPushRockerScope = scope;
  // A foot entered on its heel rocker is laid flat before its heel rises,
  // as a walking foot is (Perry and Burnfield), so the pivot passes from
  // the heel to the toes' joint with the foot at rest: passed at a rate,
  // the ankle's velocity would step by that rate times the foot's length.
  // The foot comes flat in the share of the push its pitch is of the whole
  // turn, and no later than keeps a foot entered rolling down above the
  // floor: toward the end the carried rate's term falls as four times the
  // cube of the time left and the pitch as ten times it.
  const lowered: number =
    supportPitch > 0
      ? Math.min(
          (P * supportPitch) / (supportPitch + JUMP_PUSH_HEEL),
          rolling < 0 ? (2.5 * supportPitch) / -rolling : P,
        )
      : 0;
  const span: number = P - lowered;
  const start: number = Math.min(supportPitch, 0);
  const heelAt: ((
  pitch: number,
  contact?: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement) | undefined =
    lowered > 0
      ? prepareHumanFootPivot(body, takeoff, "heel", heel, supportHeading)
      : undefined;
  const ballAt: (
  pitch: number,
  contact?: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanFootPivot(body, takeoff, "mtp", ball, supportHeading);
  const heelContact: ((toes: number) => IAutoMovieVector3) | undefined =
    lowered > 0 ? prepareHumanFootOffset(body, takeoff, "heel") : undefined;
  const ballContact: (toes: number) => IAutoMovieVector3 =
    prepareHumanFootOffset(body, takeoff, "mtp");
  const heelRise: (hip: IAutoMovieVector3, pitch: number, dorsalAt?: number) => number =
    prepareWalkLegHeelRise(
      body,
      takeoff,
      ball,
      supportHeading,
      WALK_LEG_ROCKER,
    );
  // The flat foot's heel then rises by the rule a walking stance rises by:
  // asked from flat to its take-off pitch, and no later than the ankle's
  // dorsal limit asks. A foot the walk held by that rule is met by it.
  // The rule reads the hip the planted leg stands from (`standing`).
  const short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number =
    prepareHumanPostureShort(body, HUMAN_POSTURE_KNEE);
  function ruled(
    phase: IJumpPushPhase,
    resolution?: IAutoMoviePoseResolution.Getter,
  ): number {
    const hip: IAutoMovieVector3 = hipJoints(
      body,
      phase.root,
      humanPostureHeading({ yaw: phase.yaw, pitch: 0, roll: 0 }),
      phase.pelvis,
      resolution?.(),
    )[takeoff];
    const asked: number =
      Math.min(start, -JUMP_PUSH_HEEL) *
      AutoMovieEngineMotionSampling.minimumJerkShare(
        (phase.seconds - lowered) / span,
      );
    const stood: IAutoMovieVector3 | undefined = jumpPushStanding(
      hip,
      ballAt(asked).ankle,
      short,
    );
    return stood === undefined ? asked : heelRise(stood, asked);
  }
  // What the entry's pitch and pitch rate differ from the rule's by is
  // eased out over the rise. A heel coming down about the ball is carried
  // no longer than lays the foot flat, where the pivot would pass to the
  // heel. The rule's slope at the rise's start is its second-order
  // one-sided difference over two steps of `STEP` seconds, whose O(STEP^2)
  // error is far below a degree per second for a rule that changes over
  // the push's tenths of a second.
  const edge: IOfEdge = ((): IOfEdgeResult => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution();
    const met: number = ruled(sample(lowered), read);
    const excess: number =
      (supportPitch > 0 ? 0 : rolling) -
      (-3 * met +
        4 * ruled(sample(lowered + STEP), read) -
        ruled(sample(lowered + 2 * STEP), read)) /
        (2 * STEP);
    return { met, excess };
  })();
  // The rule's heel-rise search, solved at knots AutoKnots places over the
  // rise (Vitenti et al. 2024, arXiv:2412.13423) and read between them from
  // a knot trajectory (`prepareHumanSampledTrajectory`), so a read searches nothing.
  const rule: (seconds: number) => number[] = ((): ((
    seconds: number,
  ) => number[]) => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution();
    return prepareHumanSampledTrajectory({
      from: lowered,
      to: lowered + span,
      sample: (t: number): number[] => [ruled(sample(t), read)],
      tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
      step: HUMAN_ARM_TRAJECTORY_STEP,
    });
  })();
  const gap: number = start - edge.met;
  const excess: number = edge.excess;
  const carried: number =
    excess > 0
      ? Math.min(
          span,
          -start / (AutoMovieEngineMotionSampling.carriedRatePeak() * excess),
        )
      : span;
  function pitchAt(phase: IJumpPushPhase): number {
    const t: number = phase.seconds;
    return t < lowered
      ? supportPitch *
          (1 - AutoMovieEngineMotionSampling.minimumJerkShare(t / lowered)) +
          rolling * AutoMovieEngineMotionSampling.carriedRate(lowered, t)
      : rule(t)[0]! +
          gap *
            (1 -
              AutoMovieEngineMotionSampling.minimumJerkShare(
                (t - lowered) / span,
              )) +
          (carried > CARRY
            ? excess *
              AutoMovieEngineMotionSampling.carriedRate(carried, t - lowered)
            : 0);
  }

  return { lowered, heelAt, ballAt, heelContact, ballContact, pitchAt };
}

/*
 * What a jump push's rocker reads and what it is.
 */

/*
 * What a jump push builds its rocker from.
 */
export interface IJumpPushRockerScope {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The foot that pushes off.
   */
  takeoff: AutoMovieHumanSide;

  /*
   * The take-off foot's heel, world metres.
   */
  heel: IAutoMovieVector3;

  /*
   * The take-off foot's toes' joint once flat, world metres.
   */
  ball: IAutoMovieVector3;

  /*
   * The take-off foot's heading, degrees.
   */
  supportHeading: number;

  /*
   * The take-off foot's pitch as entered, degrees; positive with the toes up.
   */
  supportPitch: number;

  /*
   * The push-off's seconds.
   */
  P: number;

  /*
   * The take-off foot's entered pitch rate, degrees per second.
   */
  rolling: number;

  /*
   * The push's phase sampler (`jumpPush.IPush.sample`).
   */
  sample: IJumpPushPush["sample"];

  /*
   * The shortest carry whose carried-rate term is evaluated, seconds.
   */
  CARRY: number;
}

/*
 * The rocker's pivots, contacts and pitch.
 */
export interface IJumpPushRockerRocker {
  /*
   * When the foot comes flat, push seconds; zero for a foot entered flat.
   */
  lowered: number;

  /*
   * The foot about its heel at a pitch, while it comes flat.
   */
  heelAt: ((
  pitch: number,
  contact?: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement) | undefined;

  /*
   * The foot about its toes' joint at a pitch.
   */
  ballAt: (
  pitch: number,
  contact?: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * The heel's contact offset, while the foot comes flat.
   */
  heelContact: ((toes: number) => IAutoMovieVector3) | undefined;

  /*
   * The toes' joint's contact offset.
   */
  ballContact: (toes: number) => IAutoMovieVector3;

  /*
   * The take-off foot's pitch at a push sample.
   * Parameter phase: The push sample.
   * Parameter resolution: The borrowed forward-kinematics reader, if any.
   * Returns: The pitch, degrees.
   */
  pitchAt: (
    phase: IJumpPushPhase,
    resolution?: IAutoMoviePoseResolution.Getter,
  ) => number;
}

/*
 * The finite-difference step of the heel rule's slope, seconds.
 */
const STEP: number = 1e-3;

interface IOfEdgeResult {
  met: number;
  excess: number;
}

interface IOfEdge { met: number; excess: number }
