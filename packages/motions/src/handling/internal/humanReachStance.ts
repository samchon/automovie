import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanTouchStance } from "../../compose/internal/AutoMovieMotionHumanTouchStance";
import { pickUpAdjust } from "./pickUpAdjust";
import { pickUpPosture } from "./pickUpPosture";
import { pickUpPostureShoulder } from "./pickUpPostureShoulder";

/*
 * The body a hand works from when its wrist must reach a set of stops, chosen
 * as a pick up chooses the body it grasps from (`pickUpStance`): the entry's
 * where its arm reaches every stop, else the entry lowered toward the farthest
 * stop by the bend law's stoop or squat, or a seated body leaned
 * (`pickUpPosture.lowered`), then turned toward it (`pickUpAdjust.turned`),
 * then, from a standing body, one adjustment step toward it
 * (`pickUpAdjust.stepped`): the first of these from which the arm reaches every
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
  function reachesAll(posture: IAutoMovieMotionHumanPosture): boolean {
    const reaches: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean =
      pickUpPosture.reaches(context, side, posture);
    return stops.every((point: IAutoMovieVector3): boolean =>
      reaches({ point, rotation }),
    );
  }
  if (reachesAll(context.entry.posture)) return null;
  const shoulder: IAutoMovieVector3 = pickUpPostureShoulder(
    context,
    side,
    context.entry.posture,
  );
  let farthest: IAutoMovieVector3 = stops[0]!;
  for (const stop of stops)
    if (
      AutoMovieEngineVector3.distance(stop, shoulder) >
      AutoMovieEngineVector3.distance(farthest, shoulder)
    )
      farthest = stop;
  const standing: boolean = context.entry.base.kind === "standing";
  // The lowering brings the shoulder within the arm of the farthest stop,
  // then nearer by each of `NEARER`'s shares in turn while another stop is
  // still beyond: a route bowing away elsewhere asks a little more.
  const arm: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  function lowering(
    share: number,
  ): (grip: IAutoMovieVector3) => pickUpPosture.IStance {
    return (grip: IAutoMovieVector3): pickUpPosture.IStance =>
      pickUpPosture.lowered(context, side, grip, share * arm);
  }
  let stance: pickUpPosture.IStance | null = null;
  for (const share of NEARER) {
    const tried: pickUpPosture.IStance | null = standing
      ? (AutoMovieMotionHumanTouchStance.attempt(lowering(share), farthest) ??
        null)
      : lowering(share)(farthest);
    if (tried === null) break;
    stance = tried;
    if (reachesAll(stance.posture)) return stance;
  }
  const turned: pickUpPosture.IStance = pickUpAdjust.turned(
    context,
    side,
    farthest,
    stance ?? {
      posture: context.entry.posture,
      at: (): IAutoMovieMotionHumanPosture => context.entry.posture,
      lower: (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => posture,
    },
  );
  stance = turned;
  if (reachesAll(stance.posture) || !standing) return stance;
  return pickUpAdjust.stepped(context, side, farthest, stance) ?? stance;
}

/*
 * The shares of the arm's length the stance's lowering asks the shoulder to
 * come within of the farthest stop, in turn: the arm's own length first, the
 * bend law's reach, then nearer in steps a hand's depth or less (provisional:
 * chosen to a route's bow, read from no source).
 */
const NEARER: readonly number[] = [1, 0.95, 0.9, 0.85];
