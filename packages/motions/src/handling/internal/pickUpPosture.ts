import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBendLower,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { chooseHumanTouchStance } from "../../internal/touch-placement/chooseHumanTouchStance";
import { prepareBendLowerLateralTilt } from "../../internal/bend-lowering/prepareBendLowerLateralTilt";
import { prepareBendLowerLower } from "../../internal/bend-lowering/prepareBendLowerLower";
import { prepareBendLowerStance } from "../../internal/bend-lowering/prepareBendLowerStance";
import { bend } from "../../everyday/internal/bend";
import { prepareBendLowerFold } from "../../everyday/internal/prepareBendLowerFold";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrameLocal } from "../../internal/reference-frames/prepareHumanFrameLocal";
import { pickUpPostureLeaned } from "./pickUpPostureLeaned";
import { preparePickUpPostureShoulder } from "../../internal/prop-handling/preparePickUpPostureShoulder";

/*
 * The body a pick up reaches from, and the reach it reads.
 *
 * A grip the arm reaches from the posture the action is entered in is taken
 * from that posture. A grip it does not reach, from a standing body, is taken
 * by lowering the body the way the bend law lowers it, the strategy chosen from
 * the grip's height (`bend.lowering`): a stoop that inclines the trunk only as
 * far as the shoulder must come to the grip, a slight lean at a counter, a deep
 * one at a low shelf, a semi-squat below mid-shank and a squat where that
 * cannot reach, the hips moved back to keep the body over its feet. Whole-body
 * reaching apportions the movement among the legs, the trunk and the arm under
 * two constraints, the hand on the target and the centre of mass over the base
 * of support (Sha and Thomas 2011, arXiv:1108.1940), and the posture people
 * choose between a stoop and a squat depends on the height of what they take
 * (Burgess-Limerick et al. 2001, Hum Mov Sci 20:549). A grip a seated body does
 * not reach is taken by leaning the trunk forward from the seat, the feet and
 * the seat kept (`SEATED_LEAN`). A grip no lowering or lean reaches, or one
 * beyond the arm from a body that neither stands nor sits, is refused: the
 * person stands and steps closer first.
 */
export namespace pickUpPosture {
  /*
   * The lowerings a pick-up's stance is chosen among, in its order.
   */
  export type Lowering = "auto" | "squat";

  /*
   * The furthest a seated trunk leans forward from the seat to reach, degrees:
   * a search bound (provisional: no source gives the trunk's angle from
   * vertical at a seated reach's limit; a seated pick up from the floor flexes
   * the lumbar spine about 50 degrees, Shum, Crosbie and Lee 2007, Eur Spine J
   * 16:749, Table 2), the reach itself bounded by `SEATED_REACH`.
   */
  export const SEATED_LEAN: number = 60;

  /*
   * How far a seated person reaches from the shoulder, shares of the arm's
   * length (acromion to fingertip, the hand included), straight ahead and to
   * the reaching arm's side: 163.3 and 125.2 percent (Haas et al. 2023, PLoS
   * One 18:e0289115, Table 4, 15 healthy adults on a stable seat, feet
   * supported); between them the squared cosine and sine of the angle from the
   * facing blend them.
   */
  export const SEATED_REACH: readonly [number, number] = [1.633, 1.2515];

  /*
   * The original lowering, borrowing observations only for the current person
   * call.
   */
  export interface IStance {
    /*
     * The posture at the bottom: the entry's, or the entry lowered.
     */
    posture: IAutoMovieMotionHumanPosture;

    /*
     * The body at a share down, entry at zero and bottom at one.
     */
    at: (ratio: number, projection?: IROM) => IAutoMovieMotionHumanPosture;

    /*
     * Carry the lowering onto a current posture of the same base.
     */
    lower: (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      projection?: IROM,
    ) => IAutoMovieMotionHumanPosture;

    /*
     * The adjustment step the stance takes, if any: the stepping foot and the
     * shares of the way down at which it leaves the floor and lands.
     */
    step?: IStanceStep;
  }

  /*
   * The entry's body lowered until the arm reaches a grip, the trunk leaned
   * toward a grip beside or behind the shoulder rather than pitched away from
   * it; a seated body is leaned instead.
   * Parameter context: The action's context; its entry posture is lowered.
   * Parameter side: The reaching arm.
   * Parameter grip: The grip point, world metres.
   * Parameter reach: How near the shoulder must come to the grip, metres; a palm
   * laid on it when absent (`bendLowerPitch`).
   * Returns: The lowered stance.
   * When the entry neither stands nor sits, or no
   * lowering or lean brings the shoulder within reach: the person stands and
   * steps closer first.
   */
  export function lowered(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
    grip: IAutoMovieVector3,
    reach?: number,
  ): IStance {
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    if (context.entry.base.kind === "seated")
      return pickUpPostureLeaned(context, side, grip, reach);
    const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
      preparePickUpPostureShoulder(context, side);
    if (context.entry.base.kind !== "standing")
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "prop",
        value: context.entry.base.kind,
        feasible: { kind: "alternatives", values: ["standing"] },
        reason: `${context.subject}: the grip at ${grip.y.toFixed(3)} m is beyond the ${side} arm from a ${context.entry.base.kind} body, which a pick up does not lower`,
        fix: "stand and step closer first, or bring the prop within the arm's reach",
      });
    // A grip level with or behind the reaching shoulder's frontal plane is
    // one a forward inclination only carries the shoulder away from, so the
    // trunk is directed toward it sideways, as the bend law aligns it with a
    // unilateral contact (`bendLowerLateralTilt`); a grip ahead keeps the
    // sagittal trajectory.
    const lateral: number =
      prepareHumanFrameLocal({ origin: entry.root, yaw: entry.yaw })(grip).z <=
      context.body.rest[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ]!.z
        ? prepareBendLowerLateralTilt(context.body, side)(entry, grip)
        : 0;
    const fold: ReturnType<typeof prepareBendLowerFold> = prepareBendLowerFold(
      context.body,
    );
    const complete: ReturnType<typeof prepareBendLowerStance> =
      prepareBendLowerStance(context.body, context.entry);
    const upright: IAutoMovieMotionHumanPosture = complete(entry);
    // The lowerings are the law's candidates in its order, the automatic
    // strategy and then the squat, each checked as Algorithm 1 checks a base
    // (`chooseHumanTouchStance`): its arm reaches the grip
    // and its key keeps the trunk out of the thighs within the tangle
    // audit's skin, since the pick-up shows its key as solved. A squat
    // lowers the trunk on the knees and hips rather than folding the lumbar
    // spine onto the thighs (`bendLowerFold`; Kingma et al. 2010).
    function lowering(
      strategy: pickUpPosture.Lowering,
    ): IAutoMovieMotionHumanBendLower.ISolved {
      const candidate: IAutoMovieMotionHumanBendLower.ISolved =
        bend.prepareLowering(
          context.body,
          side,
          strategy,
        )(upright, grip, reach, undefined, undefined, lateral);
      const folded: number = fold(upright, lateral, candidate);
      if (folded > AutoMovieEngineFilmTolerance.SELF)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "prop",
          value: folded,
          feasible: {
            kind: "range",
            minimum: null,
            maximum: AutoMovieEngineFilmTolerance.SELF,
            unit: "m",
          },
          reason: `the ${candidate.strategy} folds the trunk ${(folded * 1000).toFixed(1)} mm into the thighs`,
          fix: "step closer to the prop first",
        });
      return candidate;
    }
    let solved: IAutoMovieMotionHumanBendLower.ISolved;
    try {
      solved = chooseHumanTouchStance<
        pickUpPosture.Lowering,
        IAutoMovieMotionHumanBendLower.ISolved
      >({ candidates: ["auto", "squat"], reach: lowering });
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "prop",
        value: grip.y,
        feasible: error.feasible,
        reason: `${context.subject}: no stoop or squat brings the ${side} hand to the grip at ${grip.y.toFixed(3)} m high, ${AutoMovieEngineVector3.length({ ...AutoMovieEngineVector3.subtract(grip, shoulder(entry)), y: 0 }).toFixed(3)} m from the shoulder across the floor (${error.message})`,
        fix: "step closer to the prop first",
      });
    }
    const prepare: ReturnType<typeof prepareBendLowerLower> = prepareBendLowerLower(
      context.body,
      solved.strategy,
    );
    const lower: IStance["lower"] = (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture =>
      ratio === 0
        ? posture
        : prepare(
            complete(posture),
            solved.pitch * ratio,
            ratio,
            solved.lean * Math.sin((solved.pitch * ratio * Math.PI) / 180),
            lateral,
          );
    const at: IStance["at"] = (ratio: number): IAutoMovieMotionHumanPosture =>
      ratio === 0 ? entry : lower(upright, ratio);
    return { posture: at(1), at, lower };
  }

  /*
   * Whether a wrist goal lies within the straight arm's reach from its shoulder
   * in a posture: the reach `prepareReachable` refuses beyond, for a grasp
   * search to admit by (`HumanGrasp.reachable`'s `admits`), so the search never
   * chooses a wrist the law then refuses.
   * Parameter context: The action's context.
   * Parameter side: The arm.
   * Returns: At a posture the arm reaches from, whether a wrist goal is within
   * reach.
   */
  export function prepareReaches(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean {
    const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
      preparePickUpPostureShoulder(context, side);
    const limit: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): ((wrist: IAutoMovieMotionHumanHand.IWrist) => boolean) => {
      const from: IAutoMovieVector3 = shoulder(posture);
      return (wrist: IAutoMovieMotionHumanHand.IWrist): boolean =>
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(wrist.point, from),
        ) <=
        limit + 1e-6;
    };
  }

  /*
   * Prepare the check that refuses a wrist goal beyond the straight arm's reach
   * from its shoulder in a posture.
   * Parameter context: The action's context.
   * Parameter side: The arm.
   * Returns: At a posture the arm reaches from, the wrist check, which refuses
   * when the goal is farther than the upper arm and forearm together: the person
   * bends or steps closer first.
   */
  export function prepareReachable(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => (wrist: IAutoMovieVector3) => void {
    const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
      preparePickUpPostureShoulder(context, side);
    const limit: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): ((wrist: IAutoMovieVector3) => void) => {
      const from: IAutoMovieVector3 = shoulder(posture);
      return (wrist: IAutoMovieVector3): void => {
        const distance: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(wrist, from),
        );
        if (distance > limit + 1e-6)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "prop",
            value: distance,
            feasible: { kind: "range", minimum: 0, maximum: limit, unit: "m" },
            reason: `${context.subject}: the grip lies ${distance.toFixed(3)} m from the ${side} shoulder, beyond the arm's ${limit.toFixed(3)} m; bend or step closer first`,
            fix: "bend or step closer first",
          });
      };
    };
  }
}

/*
 * The record of `IStanceStep`'s site.
 */
type IStanceStep = { side: AutoMovieHumanSide; off: number; on: number };

/*
 * Genuine current-person ROM projection borrowed only by actual solved
 * observations.
 */
type IROM = IAutoMovieMotionHumanPosture.Projection | undefined;
