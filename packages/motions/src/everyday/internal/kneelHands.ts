import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmPlanned } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { motionClock } from "../../compose/internal/motionClock";
import { bendFloorHand } from "./bendFloorHand";
import { braceOnThigh } from "./braceOnThigh";
import type { kneelPhaseTable } from "./kneelPhaseTable";

/*
 * A kneel's hands (`kneel.plan`): onto the thighs while the hips lower and off
 * them as the body starts to rise, the arms laid in one group, the hands opened
 * flat as the palms come to the thighs (`bendFloorHand`). Read from the plan's
 * context, body, clock, phases and the first phase up.
 * Parameter scope: What the plan's hands are laid from.
 * Returns: Each hand's arm and opening primitives.
 */
export function kneelHands(scope: kneelHands.IScope): kneelHands.IHands {
  const { context, body, clock, phases, next, duration }: kneelHands.IScope =
    scope;
  // A half kneel can reach the raised thigh as the first knee lands. With
  // neither thigh raised, the upright trunk cannot reach the distal site.
  // Land half a hand length below the hip instead, after both thighs settle.
  const firstUp: kneelPhaseTable.IPhase | undefined = next;
  const half: boolean = (context.params.kind ?? "one") === "one";
  const contact: string = half ? phases[2]!.name : "settled";
  const segmentShare: number | undefined = half
    ? undefined
    : Math.min(1, body.measure.hand / (2 * body.measure.thigh));
  const handDown: ReturnType<typeof motionClock.prepare> = motionClock.prepare(
    clock,
    "lowering",
    contact,
  );
  const handUp: ReturnType<typeof motionClock.prepare> | undefined =
    firstUp === undefined
      ? undefined
      : motionClock.prepare(clock, firstUp.name, "end");
  const armEnd: number = firstUp === undefined ? clock.at("settled") : duration;
  const armSpan: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: clock.at("lowering"),
    ready: clock.at(contact),
    relax: firstUp === undefined ? armEnd : clock.at(firstUp.name),
    end: armEnd,
  };
  function lowered(seconds: number): number {
    // A held key needs no interpolation, as in Godot Animation::_interpolate
    // (scene/resources/animation.cpp), where a stopped transition reads its key.
    if (seconds < armSpan.ready) return handDown.progress(seconds);
    if (handUp === undefined || seconds <= armSpan.relax) return 1;
    return 1 - handUp.progress(seconds);
  }
  const arms: IAutoMovieMotionHumanArmPlanned.ITogether =
    AutoMovieMotionHumanArmPlanned.together(context.handover, true, context.tempo);
  function hand(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive {
    return braceOnThigh(
      context,
      side,
      AutoMovieMotionHumanArmAngles.angles(context.entry.pose, side),
      duration,
      lowered,
      armSpan,
      arms,
      true,
      "surface",
      segmentShare,
    );
  }

  // The hands open onto the thighs as the palms come to them, as the crouch's
  // do: a relaxed hand's curled fingers would go into the thigh it lies on,
  // and the flat hand's thumb, which projects past the palm, is turned on
  // its metacarpal until it clears the palm's plane, as a palm laid on the
  // floor's is (`bendFloorHand`).
  function open(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive {
    return bendFloorHand(body, context.entry.posture, side, duration, lowered);
  }

  return { hand, open };
}

/*
 * What a kneel's hands read and what they are.
 */
export namespace kneelHands {
  /*
   * What a kneel plan lays its hands from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The travel clock.
     */
    clock: IAutoMovieMotionClock;

    /*
     * The phases.
     */
    phases: kneelPhaseTable.IPhase[];

    /*
     * The first phase after the settled hold, if the kneel rises.
     */
    next: kneelPhaseTable.IPhase | undefined;

    /*
     * The travel seconds.
     */
    duration: number;
  }

  /*
   * Each hand's primitives.
   */
  export interface IHands {
    /*
     * The hand's arm onto the thigh.
     * Parameter side: The hand.
     * Returns: The primitive.
     */
    hand: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPrimitive;

    /*
     * The hand opened onto the thigh.
     * Parameter side: The hand.
     * Returns: The primitive.
     */
    open: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanPrimitive;
  }
}
