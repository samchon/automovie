import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { rangeSteppingFoot } from "../../compose/locomotion/rangeSteppingFoot";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/AutoMovieMotionHumanArmTrajectory";
import { AutoMovieMotionHumanHand } from "../../compose/internal/AutoMovieMotionHumanHand";
import { prepareHumanPostureCorrection } from "../../compose/internal/prepareHumanPostureCorrection";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { HUMAN_BALANCE_TOLERANCE } from "../../compose/internal/HumanBalance";
import { humanTrunkIncline } from "../../compose/internal/HumanTrunk";
import type { prepareGroundedBalance } from "./prepareGroundedBalance";
import { rangeSteppingFootPitch } from "../../compose/locomotion/rangeSteppingFoot";
import { walkLegDorsal } from "../../compose/locomotion/walkLeg";
import { prepareLowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { prepareStandingLegs } from "../../compose/locomotion/prepareStandingLegs";

/*
 * A brace's posture without its arms at a second (`brace.plan`): the root, lean
 * and legs on the set curve, balanced over the bearing feet, the rear foot
 * unloaded over the preparatory shift and loaded again on landing, and the
 * hands opened flat once the brace begins. Read from the plan's body, set
 * curve, feet and balance.
 * Parameter scope: What the plan's body posture is read from.
 * Returns: The posture without its arms at a second.
 */
export function braceBody(scope: braceBody.IScope): braceBody.BodyAt {
  const {
    body,
    duration,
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
    SET,
  }: braceBody.IScope = scope;
  // The posture without its arms at a second: the root, lean and legs on
  // the set curve, and the hands opened flat once the brace begins.
  const lower: ReturnType<typeof prepareLowerHumanPosture> =
    prepareLowerHumanPosture(body);

  // The posture on the set curve before the grounded balance.
  function rawAt(
    t: number,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IAutoMovieMotionHumanPosture {
    const s: number = AutoMovieEngineMotionSampling.minimumJerkShare(t / SET);
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(start, goal, s);
    const tilt: ReturnType<typeof humanTrunkIncline> = humanTrunkIncline(
      relaxed,
      lean * s * bearing,
    );
    const leftFoot: ReturnType<typeof footAt> = footAt("left", t);
    const rightFoot: ReturnType<typeof footAt> = footAt("right", t);
    const legs: IAutoMovieMotionHumanPosture["limbs"] = legsAt(root, {
      left: leftFoot.ankle,
      right: rightFoot.ankle,
    });
    for (const side of ["left", "right"] as const) {
      const limb: PlanBodyAtLimb = side === "left" ? "leftLeg" : "rightLeg";
      if (!(side === "left" ? leftFoot : rightFoot).planted)
        legs[limb] = { ...legs[limb]!, planted: false };
    }
    return lower(
      {
        root,
        yaw,
        pitch: tilt.pitch,
        roll: 0,
        joints: tilt.joints,
        limbs: legs,
      },
      resolution,
    );
  }

  // The grounded balance, solved at its knots on that posture and read from
  // their trajectory (`prepareHumanPostureCorrection`): the step's lift and
  // landing and the set's end change its support.
  const corrected: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieMotionHumanPosture =
    window === null
      ? (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
          posture
      : prepareHumanPostureCorrection(
          (t: number): IAutoMovieMotionHumanPosture => rawAt(t),
          window,
          [swing[0], swing[1], SET],
          (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieMotionHumanPosture => adjust(posture, t),
          {
            root: HUMAN_BALANCE_TOLERANCE,
            angle: AutoMovieEngineRomTolerance,
            step: HUMAN_ARM_TRAJECTORY_STEP,
          },
        );
  // The rear foot unloads over the preparatory shift and accepts weight
  // over the same transfer time on landing.
  const transfer: number = swing[0];
  function load(t: number): number {
    return t < swing[0]
      ? 1 - AutoMovieEngineMotionSampling.minimumJerkShare(t / transfer)
      : AutoMovieEngineMotionSampling.minimumJerkShare(
          Math.max(0, t - swing[1]) / transfer,
        );
  }
  // Its heel's rise, the one search of a read, solved at knots AutoKnots
  // places (Vitenti et al. 2024, arXiv:2412.13423) to the rise's angular
  // resolution (`AutoMovieEngineRomTolerance`), knots forced where the foot leaves and
  // lands, and read from their trajectory.
  const rise: (seconds: number) => number[] = ((): ((
    seconds: number,
  ) => number[]) => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution();
    return prepareHumanSampledTrajectory({
      from: 0,
      to: swing[1] + transfer,
      marks: [swing[0], swing[1]],
      sample: (t: number): number[] => [
        rangeSteppingFootPitch(
          body,
          corrected(rawAt(t), t),
          back,
          read,
          walkLegDorsal(load(t)),
        ),
      ],
      tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
      step: HUMAN_ARM_TRAJECTORY_STEP,
    });
  })();
  function bodyAt(
    seconds: number,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IAutoMovieMotionHumanPosture {
    const t: number = Math.min(duration, Math.max(0, seconds));
    const s: number = AutoMovieEngineMotionSampling.minimumJerkShare(t / SET);
    let posture: IAutoMovieMotionHumanPosture = corrected(
      rawAt(t, resolution),
      t,
    );
    // The rear foot's forefoot keeps the planned trajectory while its heel
    // gives to the actual shank, at its prepared pitch.
    if (t > 0 && t < swing[1] + transfer)
      posture = rangeSteppingFoot(
        body,
        posture,
        back,
        prepareHumanPoseResolution(resolution),
        walkLegDorsal(load(t)),
        rise(t)[0]!,
      );
    // The hands open on the set's own share: written flat at once from
    // the first instant past zero, the fingers jumped from the entry's.
    return s <= 0
      ? posture
      : {
          ...posture,
          joints: {
            ...posture.joints,
            ...AutoMovieMotionHumanHand.fingers("left", "flat", 0, s),
            ...AutoMovieMotionHumanHand.fingers("right", "flat", 0, s),
          },
        };
  }

  return bodyAt;
}

/*
 * What a brace's body posture reads and what it is.
 */
export namespace braceBody {
  /*
   * What a brace plan reads its body posture from.
   */
  export interface IScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The brace's seconds.
     */
    duration: number;

    /*
     * The entry heading, degrees.
     */
    yaw: number;

    /*
     * The entry root.
     */
    start: IAutoMovieVector3;

    /*
     * The set root.
     */
    goal: IAutoMovieVector3;

    /*
     * The relaxed upright joints.
     */
    relaxed: IAutoMovieMotionHumanPosture["joints"];

    /*
     * The trunk's lean into the force, degrees.
     */
    lean: number;

    /*
     * The share of the lean along the heading.
     */
    bearing: number;

    /*
     * A foot's ankle and plant at a second.
     * Parameter side: The foot.
     * Parameter t: Seconds.
     * Returns: The ankle and whether it is planted.
     */
    footAt: (side: AutoMovieHumanSide, t: number) => IFoot;

    /*
     * The legs' goals on a root (`stand.prepareLegs`).
     */
    legsAt: ReturnType<typeof prepareStandingLegs>;

    /*
     * The grounded balance's adjustment.
     */
    adjust: ReturnType<typeof prepareGroundedBalance>;

    /*
     * The grounded balance's window.
     */
    window: IAutoMovieMotionHumanBalance.Window;

    /*
     * When the stepping foot leaves and lands, seconds.
     */
    swing: readonly [number, number];

    /*
     * The foot that steps back.
     */
    back: AutoMovieHumanSide;

    /*
     * The lead time to the set posture, seconds (`brace.SET`).
     */
    SET: number;
  }

  /*
   * A foot's ankle and whether it is planted.
   */
  export interface IFoot {
    /*
     * The ankle, world metres.
     */
    ankle: IAutoMovieVector3;

    /*
     * Whether the foot is planted.
     */
    planted: boolean;
  }

  /*
   * The posture without its arms at a second.
   * Parameter seconds: Seconds.
   * Parameter resolution: The borrowed forward-kinematics source, if any.
   * Returns: The posture.
   */
  export type BodyAt = (
    seconds: number,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieMotionHumanPosture;
}
/*
 * The alternatives of `PlanBodyAtLimb`'s site.
 */
type PlanBodyAtLimb = "leftLeg" | "rightLeg";
