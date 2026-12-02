import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAttemptHumanTouchStance } from "../../compose/internal/attemptHumanTouchStance";
import { BEND_LOWER_REACH } from "../../compose/internal/BEND_LOWER_REACH";
import { pickUpAdjust } from "./pickUpAdjust";
import { pickUpAdjustStepped } from "./pickUpAdjustStepped";
import { pickUpPosture } from "./pickUpPosture";
import { preparePickUpPostureShoulder } from "./pickUpPostureShoulder";

/*
 * The body a hand works from when its wrist must reach a set of stops, chosen
 * as a pick up chooses the body it grasps from (`pickUpStance`): the entry's
 * where its arm reaches every stop, else the entry lowered toward the farthest
 * stop by the bend law's stoop or squat, or a seated body leaned
 * (`pickUpPosture.lowered`), then turned toward it (`pickUpAdjust.turned`),
 * then, from a standing body, one adjustment step toward it
 * (`pickUpAdjustStepped`): the first of these from which the arm reaches every
 * stop. Whole-body reaching apportions the movement among the legs, the trunk
 * and the arm with the hand on its target (Sha and Thomas 2011,
 * arXiv:1108.1940), and a hand's own refusal of a place beyond the arm asks the
 * person to bend or step closer first. A put down reads it at its placement
 * and along an aperture's passage, a carrier draw at its drawn wrist.
 * Parameter context: The action's context; its entry is the body's start.
 * Parameter side: The working arm.
 * Parameter rotation: The working hand's world rotation at the stops.
 * Parameter stops: The wrist's stops, world metres.
 * Returns: The stance, or null where the entry's arm reaches every stop; the
 * last stance tried where none reaches them all, which the action's own reach
 * checks then refuse.
 */
export function humanReachStance(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
  stops: readonly IAutoMovieVector3[],
): pickUpPosture.IStance | null {
  const reachesFrom: ReturnType<typeof pickUpPosture.prepareReaches> =
    pickUpPosture.prepareReaches(context, side);
  function reachesAll(posture: IAutoMovieMotionHumanPosture): boolean {
    const reaches: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean =
      reachesFrom(posture);
    return stops.every((point: IAutoMovieVector3): boolean =>
      reaches({ point, rotation }),
    );
  }
  if (reachesAll(context.entry.posture)) return null;
  const shoulder: IAutoMovieVector3 = preparePickUpPostureShoulder(
    context,
    side,
  )(context.entry.posture);
  let farthest: IAutoMovieVector3 = stops[0]!;
  for (const stop of stops)
    if (
      AutoMovieEngineVector3.distance(stop, shoulder) >
      AutoMovieEngineVector3.distance(farthest, shoulder)
    )
      farthest = stop;
  // The lowering brings the shoulder within the arm of the farthest stop,
  // then within the bend law's reach of it while another stop is still
  // beyond (`NEARER`); the turn and the step go toward it too.
  const arm: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  return humanReachStance.choose(context, side, {
    lower: farthest,
    nearer: NEARER.map((ratio: number): number => ratio * arm),
    toward: (): IAutoMovieVector3 => farthest,
    reaches: (stance: pickUpPosture.IStance): boolean =>
      reachesAll(stance.posture),
  }).stance;
}

/*
 * The one chooser of the body a hand works from (`choose`), and what a law
 * gives it.
 */
export namespace humanReachStance {
  /*
   * What a law's reach asks of the chooser.
   */
  export interface IChoice {
    /*
     * The place the body is lowered toward, world metres.
     */
    lower: IAutoMovieVector3;

    /*
     * How near the shoulder must come to `lower` as the body is lowered, in
     * the order tried, metres; an undefined one is the lowering's own reach
     * (a palm laid on it, `pickUpPosture.lowered`).
     */
    nearer: readonly (number | undefined)[];

    /*
     * The place the body turns and steps toward from a stance, world metres.
     */
    toward(stance: pickUpPosture.IStance): IAutoMovieVector3;

    /*
     * Whether the law's hand reaches what it must from a stance.
     */
    reaches(stance: pickUpPosture.IStance): boolean;
  }

  /*
   * The stance chosen and the one a step left from.
   */
  export interface IChosen {
    /*
     * The stance the body lowered, turned or stepped into; null where the
     * entry's reaches; the last tried where none reaches.
     */
    stance: pickUpPosture.IStance | null;

    /*
     * The stance before any step: the chosen one where no step was taken.
     */
    before: pickUpPosture.IStance | null;
  }

  /*
   * The body a hand works from: the entry's where the law's hand reaches from
   * it, else the entry lowered toward the law's place by the bend law's stoop
   * or squat, or a seated body leaned (`pickUpPosture.lowered`), at each of
   * the law's reaches in turn, then turned toward it (`pickUpAdjust.turned`),
   * then, from a standing body, one adjustment step toward it
   * (`pickUpAdjustStepped`): the first of these from which the hand reaches.
   * Whole-body reaching apportions the movement among the legs, the trunk and
   * the arm (Sha and Thomas 2011, arXiv:1108.1940), and a hand's refusal of a
   * place beyond the arm asks the person to bend, turn or step closer first.
   * A standing body's lowering is one candidate of several, left behind on a
   * reach refusal (`attemptHumanTouchStance`); a seated one's
   * refusal stands.
   * Parameter context: The action's context; its entry is the body's start.
   * Parameter side: The working arm.
   * Parameter choice: The law's places, reaches and admission.
   * Returns: The stance and the one a step left from.
   */
  export function choose(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
    choice: IChoice,
  ): IChosen {
    const entry: pickUpPosture.IStance = {
      posture: context.entry.posture,
      at: (): IAutoMovieMotionHumanPosture => context.entry.posture,
      lower: (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => posture,
    };
    if (choice.reaches(entry)) return { stance: null, before: null };
    const standing: boolean = context.entry.base.kind === "standing";
    let stance: pickUpPosture.IStance | null = null;
    for (const reach of choice.nearer) {
      function lowering(grip: IAutoMovieVector3): pickUpPosture.IStance {
        return pickUpPosture.lowered(context, side, grip, reach);
      }
      const tried: pickUpPosture.IStance | null = standing
        ? (prepareAttemptHumanTouchStance(lowering)(choice.lower) ?? null)
        : lowering(choice.lower);
      if (tried === null) break;
      stance = tried;
      if (choice.reaches(stance)) return { stance, before: stance };
    }
    const base: pickUpPosture.IStance = stance ?? entry;
    const turned: pickUpPosture.IStance = pickUpAdjust.turned(
      context,
      side,
      choice.toward(base),
      base,
    );
    if (choice.reaches(turned) || !standing)
      return { stance: turned, before: turned };
    return {
      stance:
        pickUpAdjustStepped(context, side, choice.toward(turned), turned) ??
        turned,
      before: turned,
    };
  }
}

/*
 * The shares of the arm's length the stance's lowering asks the shoulder to
 * come within of the farthest stop, in turn: the arm's own length, then the
 * bend law's reach (`BEND_LOWER_REACH`, where people reaching as they like
 * lean the trunk in), the two reaches a pick up's lift is carried at
 * (`pickUpLift.raise`).
 */
const NEARER: readonly number[] = [1, BEND_LOWER_REACH];
