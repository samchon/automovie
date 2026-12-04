import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BEND_LOWER_REACH } from "../../internal/arm-placement/BEND_LOWER_REACH";
import { prepareAttemptHumanTouchStance } from "../../internal/touch-placement/prepareAttemptHumanTouchStance";
import { pickUpAdjust } from "./pickUpAdjust";
import { pickUpAdjustStepped } from "./pickUpAdjustStepped";
import { pickUpPosture } from "./pickUpPosture";
import { preparePickUpPostureShoulder } from "../../internal/prop-handling/preparePickUpPostureShoulder";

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
    entry: {
      stance: humanReachStance.entered(context.entry.posture),
      result: false,
    },
    probe: (stance: pickUpPosture.IStance): boolean =>
      reachesAll(stance.posture),
    toward: (): IAutoMovieVector3 => farthest,
    reaches: (tested: boolean): boolean => tested,
  }).stance;
}

/*
 * The one chooser of the body a hand works from (`choose`), and what a law
 * gives it.
 */
export namespace humanReachStance {
  /* A stance holding the entered posture. */
  export function entered(
    posture: IAutoMovieMotionHumanPosture,
  ): pickUpPosture.IStance {
    return { posture, at: () => posture, lower: (lowered) => lowered };
  }

  /*
   * What a law's reach asks of the chooser.
   */
  export interface IChoice<Result> {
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

    /* The law's already evaluated entry stance. */
    entry: ITested<Result>;

    /* Evaluate a new stance once when its reach is needed. */
    probe(stance: pickUpPosture.IStance, previous: Result): Result;

    /*
     * The place the body turns and steps toward from a stance, world metres.
     */
    toward(tested: Result): IAutoMovieVector3;

    /*
     * Whether the law's hand reaches what it must from a stance.
     */
    reaches(tested: Result): boolean;
  }

  /*
   * The stance chosen and the one a step left from.
   */
  export interface IChosen<Result> {
    /*
     * The stance the body lowered, turned or stepped into; null where the
     * entry's reaches; the last tried where none reaches.
     */
    stance: pickUpPosture.IStance | null;

    /* The already tested result of the chosen stance, where the choice needed it. */
    tested: Result | undefined;

    /* The result of the stance before any step. */
    before: Result;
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
  export function choose<Result>(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
    choice: IChoice<Result>,
  ): IChosen<Result> {
    const { entry }: IChoice<Result> = choice;
    if (choice.reaches(entry.result))
      return { stance: null, tested: entry.result, before: entry.result };
    const standing: boolean = context.entry.base.kind === "standing";
    let base: ITested<Result> = entry;
    for (const reach of choice.nearer) {
      function lowering(grip: IAutoMovieVector3): pickUpPosture.IStance {
        return pickUpPosture.lowered(context, side, grip, reach);
      }
      const tried: pickUpPosture.IStance | null = standing
        ? (prepareAttemptHumanTouchStance(lowering)(choice.lower) ?? null)
        : lowering(choice.lower);
      if (tried === null) break;
      const result: Result = choice.probe(tried, base.result);
      if (choice.reaches(result))
        return { stance: tried, tested: result, before: result };
      base = { stance: tried, result };
    }
    const turned: pickUpPosture.IStance = pickUpAdjust.turned(
      context,
      side,
      choice.toward(base.result),
      base.stance,
    );
    const result: Result = choice.probe(turned, base.result);
    if (choice.reaches(result) || !standing)
      return { stance: turned, tested: result, before: result };
    const stepped = pickUpAdjustStepped(
      context,
      side,
      choice.toward(result),
      turned,
    );
    return stepped === null
      ? { stance: turned, tested: result, before: result }
      : { stance: stepped, tested: undefined, before: result };
  }

  /* A tested stance with the law's result at that stance. */
  interface ITested<Result> {
    stance: pickUpPosture.IStance;
    result: Result;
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
