import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBendLower,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BEND_LOWER_REACH } from "../../internal/arm-placement/BEND_LOWER_REACH";
import { prepareBendLowerLower } from "../../internal/bend-lowering/prepareBendLowerLower";
import { prepareBendLowerStance } from "../../internal/bend-lowering/prepareBendLowerStance";
import { prepareHumanTrunkResolve } from "../../internal/trunk-pose/prepareHumanTrunkResolve";
import { prepareBendLowerSolve } from "../../everyday/internal/prepareBendLowerSolve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { pickUpPosture } from "./pickUpPosture";

/*
 * The body that carries a pick up's lift, and the judgement of the lift.
 *
 * A lift is a whole-body task: where the arm alone cannot bring the wrist to
 * its lifted place from the body the grip was taken from, the body carries the
 * rest, as whole-body reaching apportions a hand's movement among the arm, the
 * trunk and the legs (Sha and Thomas 2011, arXiv:1108.1940). The freedoms are
 * taken in order: the arm alone; then the trunk inclined toward the lifted
 * place within its sagittal range, as the bend law inclines it
 * (`bendLowerSolve`, the hips moved back to keep the body over its feet); then
 * a lowered stance straightened part of the way, never past the landing of a
 * foot it stepped. Each closes on the arm near full extension
 * (`BEND_LOWER_REACH`) first and on the straight arm after. Where none of them
 * reaches, a standing body steps for the lift (`pickUpStance`); what is still
 * beyond is left to the arm, and the plan's own hand is judged: a lift it falls
 * short of is refused.
 */
export namespace pickUpLift {
  /*
   * How the body carries a lift past the arm.
   */
  export interface IRaise {
    /*
     * The trunk's inclination at `lifted`, as the bend law solves it on the
     * stance's bottom posture; null when the trunk is not used.
     */
    trunk: ITrunk | null;

    /*
     * The share of the way down the stance holds at `lifted`, 0 to 1: 1 where
     * it does not straighten.
     */
    share: number;
  }

  /** The solved incline and its restored footing when the stance was closed. */
  interface ITrunk extends IAutoMovieMotionHumanBendLower.ISolved {
    complete?: ReturnType<typeof prepareBendLowerStance>;
  }

  /*
   * The arm alone: no trunk, no straightening.
   */
  export const ARM: IRaise = { trunk: null, share: 1 };

  /*
   * The share of the way down a straightening is scanned by before its
   * bisection (provisional: fine enough that the reach, which turns at most
   * once over the way, cannot close and open again between two steps).
   */
  export const SCAN: number = 0.05;

  /*
   * The body that brings the wrist to its lifted place.
   *
   * A standing body lowered for the grip lifts with its legs: the stance
   * straightens the least share that raises the shoulder by the lift, so the
   * arm keeps about the angles it gripped with. An arm lifting on its own
   * inside a lowered stance passes the thigh it folded beside, which the arm's
   * planned trajectory refuses. Otherwise, and where the legs do not rise far
   * enough, the arm alone, the trunk's inclination and the stance's least
   * straightening that reaches are tried in that order.
   * Parameter context: The pick up's context.
   * Parameter side: The lifting arm.
   * Parameter lifted: The wrist's lifted place, world metres.
   * Parameter lift: The asked lift, metres.
   * Parameter stance: The stance the grip was taken from, if the body moved for it.
   * Parameter held: The stance's bottom posture, the entry's when it did not.
   * Returns: The raise, `ARM` where the arm alone reaches; null where nothing
   * does, for the stance to step for the lift (`pickUpStance`).
   */
  export function raise(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
    lifted: IAutoMovieVector3,
    lift: number,
    stance: pickUpPosture.IStance | null,
    held: IAutoMovieMotionHumanPosture,
  ): IRaise | null {
    const body: IAutoMovieMotionHumanBody = context.body;
    const arm: number = body.measure.upperArm + body.measure.forearm;
    const readShoulder: ReturnType<typeof prepareHumanTrunkResolve> =
      prepareHumanTrunkResolve(body, [`${side}UpperArm`]);
    const upperArm: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
    function shoulder(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieVector3 {
      return readShoulder(posture)[upperArm]!.worldPosition;
    }
    function far(posture: IAutoMovieMotionHumanPosture): number {
      return AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(lifted, shoulder(posture)),
      );
    }
    // A straightening's share is resolved until what is left of it moves the
    // shoulder less than the arm planner's millimetre
    // (`HUMAN_ARM_TRAJECTORY_TOLERANCE`): a finer share moves nothing the
    // camera or the arm's own fit reads. The shoulder's travel over the bracket
    // scales the bracket to that step.
    function shareStep(
      from: number,
      to: number,
      at: (ratio: number) => IAutoMovieMotionHumanPosture,
    ): number {
      const travel: number = AutoMovieEngineVector3.distance(
        shoulder(at(from)),
        shoulder(at(to)),
      );
      return (
        Math.abs(to - from) *
        Math.min(1, HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000 / travel)
      );
    }
    // A foot that stepped stays where it landed: the stance straightens no
    // further than the share of the way at which it lands.
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const floor: number =
      stance?.step === undefined ? 0 : share(stance.step.on);
    const solveTrunk: ReturnType<typeof prepareBendLowerSolve> =
      prepareBendLowerSolve(body, side, "stoop");

    // A standing body lowered on its legs lifts with them: the least
    // straightening whose shoulder has risen by the lift. A seated body's
    // lean is no lift of the legs.
    if (stance !== null && context.entry.base.kind === "standing") {
      function height(posture: IAutoMovieMotionHumanPosture): number {
        return shoulder(posture).y;
      }
      const bottom: number = height(held);
      // Bound after narrowing: the hoisted `short` below reads it.
      const lowered: pickUpPosture.IStance = stance;
      function short(ratio: number): boolean {
        return height(lowered.at(ratio)) - bottom < lift;
      }
      if (!short(floor))
        return {
          trunk: null,
          share: AutoMovieEngineMath.bracketedBisection(
            short,
            1,
            floor,
            shareStep(1, floor, (ratio: number) => lowered.at(ratio)),
          ),
        };
    }
    if (far(held) <= arm + 1e-6) return ARM;
    const complete: ReturnType<typeof prepareBendLowerStance> | undefined =
      held.limbs.leftLeg !== undefined && held.limbs.rightLeg !== undefined
        ? undefined
        : prepareBendLowerStance(body, context.entry);
    const upright: IAutoMovieMotionHumanPosture = complete?.(held) ?? held;
    for (const reach of [BEND_LOWER_REACH * arm, arm]) {
      // The trunk, inclined toward the lifted place.
      try {
        return {
          trunk: {
            ...solveTrunk(upright, lifted, reach),
            ...(complete === undefined ? {} : { complete }),
          },
          share: 1,
        };
      } catch (error) {
        if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      }

      // The stance, straightened the least share that reaches: scanned up
      // from the bottom, then bisected from the step before.
      if (stance === null) continue;
      let before: number = 1;
      let reached: number | null = null;
      for (let s: number = 1 - SCAN; s > floor - SCAN; s -= SCAN) {
        const ratio: number = Math.max(floor, s);
        if (far(stance.at(ratio)) <= reach) {
          reached = ratio;
          break;
        }
        before = ratio;
      }
      if (reached === null) continue;
      return {
        trunk: null,
        share: AutoMovieEngineMath.bracketedBisection(
          (ratio: number): boolean => far(stance.at(ratio)) > reach,
          before,
          reached,
          shareStep(before, reached, (ratio: number) => stance.at(ratio)),
        ),
      };
    }
    return null;
  }

  /*
   * The body at a share of the way down and a share of the trunk's inclination.
   * Parameter body: The body.
   * Parameter raise: The raise.
   * Parameter at: The stance's body at a share of the way down.
   * Returns: The posture reader at a share of the way down and a share of the
   * trunk's inclination, each from 0 to 1.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    raise: IRaise,
    at: pickUpPosture.IStance["at"],
  ): (
    ratio: number,
    inclined: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture {
    const trunk: IRaise["trunk"] = raise.trunk;
    if (trunk === null)
      return (ratio, _inclined, projection) => at(ratio, projection);
    const lower: ReturnType<typeof prepareBendLowerLower> = prepareBendLowerLower(
      body,
      trunk.strategy,
    );
    return (ratio, inclined, projection): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = at(ratio, projection);
      if (inclined <= 0) return posture;
      const pitch: number = trunk.pitch * inclined;
      return lower(
        trunk.complete?.(posture) ?? posture,
        pitch,
        inclined,
        trunk.lean * Math.sin((pitch * Math.PI) / 180),
      );
    };
  }

  /*
   * Refuse a lift the plan's hand falls short of.
   *
   * The plan is solved at the grip's close and at `lifted`, and the hand's rise
   * between them is read against the lift: a hand the body cannot raise as far
   * as asked is refused, never lifted less in silence. Only the height counts;
   * position and attitude remain one complete limb goal throughout the lift,
   * with every other limb and digit goal preserved. The hand counts as risen
   * where it falls short by no more than the skin's give
   * (`AutoMovieEngineFilmTolerance.SELF`, 10 mm): a lift that much short
   * shows nothing the camera reads as a lift not made.
   * Parameter context: The pick up's context.
   * Parameter side: The lifting arm.
   * Parameter lift: The asked lift, metres.
   * Parameter plan: The pick up's plan.
   * Parameter closed: When the grip closes, seconds into the plan.
   * Parameter lifted: When the lift ends, seconds into the plan.
   * When the hand rises short of the lift by more than
   * the solver's tolerance.
   */
  export function judged(
    context: IAutoMovieMotionHumanActionContext<IJudgedContext>,
    side: AutoMovieHumanSide,
    lift: number,
    plan: IAutoMovieMotionHumanActionPlan,
    closed: number,
    lifted: number,
  ): void {
    if (lift <= 0) return;
    const body: IAutoMovieMotionHumanBody = context.body;
    const requested: readonly AutoMovieHumanoidBone[] = [`${side}Hand`];
    const readHand: IHumanPoseBones = preparePoseBones(body, requested);
    const hand: number = AutoMovieEngineBoneIndex[`${side}Hand`];
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    function wrist(t: number): number {
      return readHand(resolve(plan.posture(t, undefined)).pose)[hand]!
        .worldPosition.y;
    }
    const short: number = 1000 * (lift - (wrist(lifted) - wrist(closed)));
    const allowed: number = 1000 * AutoMovieEngineFilmTolerance.SELF;
    if (short > allowed)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "lift",
        value: short,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: allowed,
          unit: "mm",
        },
        reason: `${context.params.prop} taken by ${context.params.handle} cannot be lifted ${lift.toFixed(3)} m: the ${side} hand rises ${short.toFixed(1)} mm short of it, with the trunk and the legs taking what the arm cannot`,
        fix: "lift it less (`lift`), take it with the other hand, or stand where the arm can raise it",
      });
  }
}

/*
 * The record of `IJudgedContext`'s site.
 */
type IJudgedContext = {
  prop: string;
  handle: string;
};
