import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import { WALK_LEG_ROCKER } from "../locomotion/WALK_LEG_ROCKER";
import { prepareWalkLegHeelRise } from "../locomotion/prepareWalkLegHeelRise";
import { jumpPush } from "./jumpPush";

export namespace jumpPushRocker {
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
  export function prepareJumpPushRocker(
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
            (P * supportPitch) / (supportPitch + jumpPush.JUMP_PUSH_HEEL),
            rolling < 0 ? (2.5 * supportPitch) / -rolling : P,
          )
        : 0;
    const end: number = lowered + (P - lowered);
    const start: number = Math.min(supportPitch, 0);
    const heelAt: ((
    pitch: number,
    contact?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanFoot.IPlacement) | undefined =
      lowered > 0
        ? prepareHumanFootPivot(body, takeoff, "heel")(heel, supportHeading)
        : undefined;
    const ballAt: (
    pitch: number,
    contact?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanFoot.IPlacement =
      prepareHumanFootPivot(body, takeoff, "mtp")(ball, supportHeading);
    const heelContact: IAutoMovieVector3 | undefined =
      lowered > 0 ? prepareHumanFootOffset(body, takeoff, "heel")() : undefined;
    const ballContact: IAutoMovieVector3 = prepareHumanFootOffset(body, takeoff, "mtp")();
    const heelRise: (hip: IAutoMovieVector3, pitch: number, dorsalAt?: number) => number =
      prepareWalkLegHeelRise(body, takeoff)(
        ball,
        supportHeading,
        WALK_LEG_ROCKER,
      );
    // The flat foot's heel then rises by the rule a walking stance rises by:
    // asked from flat to its take-off pitch, and no later than the ankle's
    // dorsal limit asks. A foot the walk held by that rule is met by it.
    // The rule reads the hip the planted leg stands from (`standing`).
    const left: boolean = takeoff === "left";
    const terminal: number = Math.min(start, -jumpPush.JUMP_PUSH_HEEL);
    const standing: ReturnType<typeof jumpPush.prepareJumpPushStanding> =
      jumpPush.prepareJumpPushStanding(
        prepareHumanPostureShort(body)(HUMAN_POSTURE_KNEE),
      );
    const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    const minimumJerk: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function ruled(t: number): number {
      const phase: jumpPush.IJumpPushPhase = sample(t);
      const hips: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
        phase.root,
        humanPostureHeading({ yaw: phase.yaw, pitch: 0, roll: 0 }),
        phase.pelvis,
      );
      const asked: number =
        terminal * minimumJerk.share((t - lowered) / (P - lowered));
      const stood: IAutoMovieVector3 | undefined = standing(
        left ? hips.left : hips.right,
        ballAt(asked).ankle,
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
    const met: number = ruled(lowered);
    const excess: number =
      (supportPitch > 0 ? 0 : rolling) -
      (-3 * met + 4 * ruled(lowered + STEP) - ruled(lowered + 2 * STEP)) /
        (2 * STEP);
    // The rule's heel-rise search, solved at knots AutoKnots places over the
    // rise (Vitenti et al. 2024, arXiv:2412.13423) and read between them from
    // a knot trajectory (`prepareHumanSampledTrajectory`), so a read searches nothing.
    const rule: (t: number) => number[] = prepareHumanSampledTrajectory({
      start: lowered,
      end,
      sample: (t: number): number[] => [ruled(t)],
      tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
      step: HUMAN_ARM_TRAJECTORY_STEP,
    });
    const gap: number = start - met;
    const carried: number =
      excess > 0
        ? Math.min(
            P - lowered,
            -start / (AutoMovieEngineMotionSampling.carriedRatePeak() * excess),
          )
        : P - lowered;
    const loweredRate: (t: number) => number =
      AutoMovieEngineMotionSampling.prepareCarriedRate(lowered);
    const carriedRate: (t: number) => number =
      AutoMovieEngineMotionSampling.prepareCarriedRate(carried);
    function pitchAt(phase: jumpPush.IJumpPushPhase): number {
      const t: number = phase.time;
      return t < lowered
        ? supportPitch * (1 - minimumJerk.share(t / lowered)) +
            rolling * loweredRate(t)
        : rule(t)[0]! +
            gap * (1 - minimumJerk.share((t - lowered) / (P - lowered))) +
            (carried > CARRY ? excess * carriedRate(t - lowered) : 0);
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
    sample: jumpPush.IJumpPushPush["sample"];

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
    heelContact: IAutoMovieVector3 | undefined;

    /*
     * The toes' joint's contact offset.
     */
    ballContact: IAutoMovieVector3;

    /*
     * The take-off foot's pitch at a push sample.
     * Parameter phase: The push sample.
     * Returns: The pitch, degrees.
     */
    pitchAt: (
      phase: jumpPush.IJumpPushPhase,
    ) => number;
  }

  /*
   * The finite-difference step of the heel rule's slope, seconds.
   */
  const STEP: number = 1e-3;
}
