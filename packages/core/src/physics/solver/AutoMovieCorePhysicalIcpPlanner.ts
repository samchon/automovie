import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "../../internal/icp-planner/PHYSICAL_ICP_PLANNER_DEFAULTS";
import { preparePhysicalIcpPlannerCompute } from "../../internal/icp-planner/preparePhysicalIcpPlannerCompute";
import { preparePhysicalIcpPlannerSingleSupport } from "../../internal/icp-planner/preparePhysicalIcpPlannerSingleSupport";
import { preparePhysicalIcpPlannerToStandingDone } from "../../internal/icp-planner/preparePhysicalIcpPlannerToStandingDone";
import { singlePhysicalIcpPlannerSupport } from "../../internal/icp-planner/singlePhysicalIcpPlannerSupport";
import { standingPhysicalIcpPlanner } from "../../internal/icp-planner/standingPhysicalIcpPlanner";
import { toPhysicalIcpPlannerStanding } from "../../internal/icp-planner/toPhysicalIcpPlannerStanding";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlannerCmps } from "./AutoMovieCorePhysicalIcpPlannerCmps";
import type { AutoMovieCorePhysicalIcpPlannerSegments } from "./AutoMovieCorePhysicalIcpPlannerSegments";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "./AutoMovieCorePhysicalIcpPlannerTools";

/**
 * The planner's plans, parameters and builders.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/ContinuousCMPBasedICPPlanner.java
 */
export namespace AutoMovieCorePhysicalIcpPlanner {
  /**
   * Prepare a plan's reader of IHMC 201903's desired capture point and rate.
   *
   * `compute` l.452-502 and `isDone` l.643-650; the ICP controller tracks
   * the output. A one-step recovery runs three plans:
   *
   * 1. `singleSupport` at the step's start: two pivots on the support foot,
   *    then the final pivot between it and the landing foot.
   * 2. `toStanding` at touchdown: the capture point held at the centre of
   *    mass projected into the support shrunk by 8 cm; `toStandingDone` exits.
   * 3. `standing` after it: the cubic from the held point to the caller's
   *    target, the authored capture point, since the authored motion plays
   *    the planner's role while standing.
   *
   * The rate decays once a state is done only given a decay (l.287-306).
   * Points ride on the reference's frames (l.517-538, l.616-618, l.701), and
   * each update reads the present soles, so a slipping foot carries the plan.
   * Points are world floor `(x, z)`, metres; times are seconds since the plan.
   *
   * @param plan The plan.
   * @returns The reader of the desired capture point, its rate, and whether the
   *   state's duration has run out, `t` seconds after the plan was made, from
   *   the left and right sole frames then.
   */
  export function prepareCompute(
    plan: AutoMovieCorePhysicalIcpPlanner.IPlan,
  ): (t: number, soles: ISoles) => IOutput {
    return preparePhysicalIcpPlannerCompute(plan);
  }

  /** The two sole frames on the floor. */
  export interface ISoles {
    /** The left sole. */
    left: AutoMovieCorePhysicalPlanarPolygon.IFrame;

    /** The right sole. */
    right: AutoMovieCorePhysicalPlanarPolygon.IFrame;
  }

  /** A frame a double-support plan's end rides on. */
  export type IAttachment = "left" | "right" | "midFeet";

  /** A single-support plan with two pivots per support. */
  export interface ISinglePlan {
    /** The variant. */
    kind: "single";

    /** The support foot, whose sole the plan rides on. */
    side: "left" | "right";

    /** The swing duration, the state's duration, seconds. */
    duration: number;

    /** The rate's decay duration once done, seconds; undefined for none. */
    decay: number | undefined;

    /** The segmented trajectory. */
    segments: AutoMovieCorePhysicalIcpPlannerSegments.ISegments;
  }

  /** A double-support plan: the hold before standing, or standing. */
  export interface ITransferPlan {
    /** The variant. */
    kind: "transfer";

    /** The transfer duration, the state's duration, seconds. */
    duration: number;

    /** The rate's decay duration once done, seconds; undefined for none. */
    decay: number | undefined;

    /** The cubic's duration, the transfer's, seconds. */
    cubicDuration: number;

    /** The cubic's start, in the coordinates of the frame it rides on. */
    initial: ITransferPlanInitial;

    /** The cubic's end, likewise. */
    final: ITransferPlanFinal;

    /**
     * The mid-feet frame as the plan was made.
     *
     * Its forward axis stays if the soles ever coincide.
     */
    fallback: AutoMovieCorePhysicalPlanarPolygon.IFrame;
  }

  /** The final object of {@link ITransferPlan}. */
  export interface ITransferPlanFinal {
    /** The frame the cubic's end rides on. */
    frame: IAttachment;
    /** The capture point and its rate at the end, in that frame. */
    state: AutoMovieCorePhysicalIcpPlannerTools.IAttached;
  }

  /** The initial object of {@link ITransferPlan}. */
  export interface ITransferPlanInitial {
    /** The frame the cubic's start rides on. */
    frame: IAttachment;
    /** The capture point and its rate at the start, in that frame. */
    state: AutoMovieCorePhysicalIcpPlannerTools.IAttached;
  }

  /** A plan. */
  export type IPlan = ISinglePlan | ITransferPlan;

  /** The planner's output a time into a plan. */
  export interface IOutput {
    /** The desired capture point, world floor, metres. */
    position: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

    /** Its rate, metres per second. */
    velocity: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

    /** Whether the state's duration has run out (`isDone`). */
    done: boolean;
  }

  /** The planner's parameters. */
  export interface IParameters extends AutoMovieCorePhysicalIcpPlannerCmps.IParameters {
    /** The swing duration, seconds. */
    swing: number;

    /** The step's transfer duration, seconds. */
    transfer: number;

    /** The final transfer duration, seconds. */
    finalTransfer: number;

    /** The share of a transfer spent before its entry corner point. */
    transferSplit: number;

    /** The share of a swing spent on the entry pivot. */
    swingSplit: number;

    /** The longest cubic across the pivot switch, seconds. */
    maximumSplineDuration: number;

    /** The least time on the exit pivot, seconds. */
    minimumTimeOnExit: number;

    /** The rate's decay duration once done, seconds; undefined for none. */
    velocityDecay: number | undefined;

    /** The support's shrink before the hold projects the centre of mass, m. */
    holdShrink: number;

    /** The capture point error under which the hold ends, metres. */
    maxErrorToStanding: number;
  }

  /**
   * The parameters and their sources, 201903_Stable unless noted, scale 1.
   *
   * | Parameter               | Value           | Source                                                                               |
   * | ----------------------- | --------------- | ------------------------------------------------------------------------------------ |
   * | two pivots per support  | 2 way points    | Atlas `AtlasContinuousCMPPlannerParameters` l.24, l.56-59 (abstract in the code)     |
   * | exit pivot name         | `EXIT_COP`      | Atlas l.66 via `ContinuousCMPICPPlannerParameters` l.37 (abstract in the code)       |
   * | `entryOffset`           | (0, -0.005) m   | Atlas l.41 (abstract `CoPPlannerParameters` l.64)                                    |
   * | `exitOffset`            | (0, 0.025) m    | Atlas l.42                                                                           |
   * | `entryBounds`           | [0, 0.03] m     | Atlas l.78 (abstract `CoPPlannerParameters` l.50)                                    |
   * | `exitBounds`            | [-0.04, 0.08] m | Atlas l.79                                                                           |
   * | `swing`                 | 0.60 s          | Zulu `ZuluWalkingControllerParameters` l.709-712 (develop; abstract in 201903 l.333) |
   * | `transfer`              | 0.25 s          | Zulu l.703-706 (develop; abstract in 201903 l.327)                                   |
   * | `finalTransfer`         | 0.25 s          | `WalkingControllerParameters` l.349-352: the default transfer                        |
   * | `transferSplit`         | 0.5             | `ContinuousCMPICPPlannerParameters` l.67-71                                          |
   * | `swingSplit`            | 0.5             | l.85-89                                                                              |
   * | `maximumSplineDuration` | 0.5 s           | l.109-112                                                                            |
   * | `stepLengthFactor`      | 1/3             | l.48-49 and l.93-98, the exit pivot's (calculator l.217)                             |
   * | `minimumTimeOnExit`     | 0 s             | `AbstractICPPlannerParameters` l.49-52                                               |
   * | `velocityDecay`         | none            | l.56-59, not a number there                                                          |
   * | `safeDistance`          | 0.01 m          | l.62-66                                                                              |
   * | `chicken`               | 0.5             | `ReferenceCentroidalMomentumPivotLocationsCalculator` l.186-187                      |
   * | `holdShrink`            | 0.08 m          | `BalanceManager` l.265                                                               |
   * | `maxErrorToStanding`    | 0.025 m         | `TransferToStandingState` l.42                                                       |
   *
   * The number of footsteps considered (code default 3,
   * `AbstractICPPlannerParameters` l.21-24) does not change a one-step plan;
   * the toe placements stay off (`putExitCoPOnToes` false, l.69-73) and never
   * apply to a last step.
   *
   * @returns A new parameter record, with new nested offsets and bounds, on
   *   each call.
   */
  export function defaults(): IParameters {
    return {
      ...PHYSICAL_ICP_PLANNER_DEFAULTS,
      entryOffset: { ...PHYSICAL_ICP_PLANNER_DEFAULTS.entryOffset },
      exitOffset: { ...PHYSICAL_ICP_PLANNER_DEFAULTS.exitOffset },
      entryBounds: { ...PHYSICAL_ICP_PLANNER_DEFAULTS.entryBounds },
      exitBounds: { ...PHYSICAL_ICP_PLANNER_DEFAULTS.exitBounds },
    };
  }

  /**
   * Plan a recovery step's single support from standing (l.202-274).
   *
   * The support foot's entry pivot, with no earlier transfer, and exit pivot
   * toward the step; the final pivot between the feet (l.428-436); the
   * corner points backward from it (l.667-707); and the segmented path from
   * the initial capture point into the entry pivot's divergence.
   *
   * @param input The support foot, the step's foot as it will land, omega and
   *   the parameters.
   * @returns The plan; time zero is the step's start.
   */
  export function singleSupport(input: ISingleSupportInput): ISinglePlan {
    return singlePhysicalIcpPlannerSupport(input);
  }

  /** Prepare the supporting sole for every landing under the same step. */
  export function prepareSingleSupport(
    input: Omit<ISingleSupportInput, "footstep">,
  ): (
    footstep: AutoMovieCorePhysicalIcpPlannerCmps.IFoot,
    swing?: number,
  ) => ISinglePlan {
    return preparePhysicalIcpPlannerSingleSupport(input);
  }

  /**
   * Plan the hold after a recovery step lands (l.73-117, l.688-700).
   *
   * The centre of mass, projected onto the support shrunk by `holdShrink`
   * (l.815-829), rests for the final transfer (l.543-555). Its start rides
   * on the mid-feet frame or the support sole, whichever origin the last
   * desired capture point is nearer (l.524-537); its end on the mid-feet
   * frame. The support is built in the left sole's frame, a rigid copy.
   *
   * @param input The two feet in contact, the step's support side, the last
   *   desired capture point of single support, the centre of mass on the floor
   *   and the parameters.
   * @returns The plan; time zero is the touchdown.
   */
  export function toStanding(input: IToStandingInput): ITransferPlan {
    return toPhysicalIcpPlannerStanding(input);
  }

  /**
   * Prepare the hold's exit test (`TransferToStandingState.isDone` l.64-71).
   *
   * The plan is done and the capture point within `maxErrorToStanding`.
   *
   * @param parameters Overrides of `defaults()`.
   * @returns The reader of whether to stand, from the planner's output this
   *   update and the measured capture point on the floor.
   */
  export function prepareToStandingDone(
    parameters?: Partial<IParameters>,
  ): (input: IToStandingDoneInput) => boolean {
    return preparePhysicalIcpPlannerToStandingDone(parameters);
  }

  /**
   * Plan standing: the cubic from the last plan's output to a target.
   *
   * It spans the final transfer on the mid-feet frame (l.82-93, l.556-564).
   * The reference aims at the final pivot between the feet; here the caller
   * gives the authored capture point as STANDING begins, and follows the live
   * one after the cubic rests at the target (l.207-213).
   *
   * @param input The sole frames as STANDING begins; the previous plan's last
   *   output, fixed at the state's start; the target capture point and rate;
   *   and the parameters.
   * @returns The plan; time zero is the state's start.
   */
  export function standing(input: IStandingInput): ITransferPlan {
    return standingPhysicalIcpPlanner(input);
  }

  /** The `input` argument of `singleSupport`. */
  export interface ISingleSupportInput {
    /** The support foot. */
    support: AutoMovieCorePhysicalIcpPlannerCmps.IFoot;

    /** The step's foot as it will land. */
    footstep: AutoMovieCorePhysicalIcpPlannerCmps.IFoot;

    /** The pendulum's natural frequency, per second. */
    omega: number;

    /** Overrides of `defaults()`. */
    parameters?: Partial<IParameters>;
  }

  /** The `feet` of the `input` argument of `toStanding`. */
  export interface IToStandingInputFeet {
    /** The left foot in contact. */
    left: AutoMovieCorePhysicalIcpPlannerCmps.IFoot;

    /** The right foot in contact. */
    right: AutoMovieCorePhysicalIcpPlannerCmps.IFoot;
  }

  /** The input of `prepareToStandingDone`'s reader. */
  export interface IToStandingDoneInput {
    /** The planner's output this update. */
    output: IOutput;

    /** The measured capture point on the floor. */
    capture: AutoMovieCorePhysicalIcpPlannerTools.IFloor;
  }

  /** The `input` argument of `standing`. */
  export interface IStandingInput {
    /** The sole frames as STANDING begins. */
    soles: ISoles;

    /** The previous plan's last output, fixed at the state's start. */
    from: AutoMovieCorePhysicalIcpPlannerTools.IState;

    /** The target capture point and rate. */
    to: AutoMovieCorePhysicalIcpPlannerTools.IState;

    /** Overrides of `defaults()`. */
    parameters?: Partial<IParameters>;
  }

  /** The `input` argument of `toStanding`. */
  export interface IToStandingInput {
    /** The two feet in contact. */
    feet: IToStandingInputFeet;

    /** The step's support side, the transfer-from sole. */
    support: "left" | "right";

    /** The last desired capture point of single support. */
    desired: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

    /** The centre of mass on the floor. */
    center: AutoMovieCorePhysicalIcpPlannerTools.IFloor;

    /** Overrides of `defaults()`. */
    parameters?: Partial<IParameters>;
  }
}
