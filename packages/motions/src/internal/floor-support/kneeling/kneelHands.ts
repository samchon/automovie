import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import {
  prepareHumanArmAnglesAngles,
} from "../../arm-placement/prepareHumanArmAnglesAngles";
import {
  humanArmPlannedTogether,
} from "../../arm-pose-planning/humanArmPlannedTogether";
import { prepareBendFloorHand } from "../../bend-lowering/prepareBendFloorHand";
import { braceOnThigh } from "../bracing/braceOnThigh";
import type { IKneelHandScope } from "./IKneelHandScope";
import type { IKneelHands } from "./IKneelHands";
import type { IKneelPhase } from "./IKneelPhase";
import { prepareMotionClock } from "../../phase-clock/prepareMotionClock";

/**
 * A kneel's hands (`kneel.plan`): onto the thighs while the hips lower and off
 * them as the body starts to rise, the arms laid in one group, the hands opened
 * flat as the palms come to the thighs (`bendFloorHand`). Read from the plan's
 * context, body, clock, phases and the first phase up.
 * Parameter scope: What the plan's hands are laid from.
 * Returns: Each hand's arm and opening primitives.
 */
export function kneelHands(scope: IKneelHandScope): IKneelHands {
  const { context, body, clock, phases, next, duration }: IKneelHandScope =
    scope;
  // A half kneel can reach the raised thigh as the first knee lands. With
  // neither thigh raised, the upright trunk cannot reach the distal site.
  // Rest on the outside of the upright thigh, half a hand below the hip.
  // Reach for a raised knee from the step back so the thumb opens before
  // the thigh rises across its path.
  const firstUp: IKneelPhase | undefined = next;
  const half: boolean = (context.params.kind ?? "one") === "one";
  const reach: string = half ? "stepBack" : "lowering";
  const contact: string = half ? phases[2]!.name : "settled";
  // Place the palm on the lateral upper thigh half a hand below the hip,
  // capped by the body's own straight-arm vertical reach below the hip joint
  // so shorter-armed proportions (e.g. f1) never place the target beyond reach.
  const shoulderAboveHip: number =
    body.rest[AutoMovieCoreBoneIndex.leftUpperArm]!.y -
    body.rest[AutoMovieCoreBoneIndex.leftUpperLeg]!.y;
  const armLength: number = body.measure.upperArm + body.measure.forearm;
  const wristReachY: number = Math.sqrt(
    Math.max(0, armLength * armLength - 0.1 * 0.1),
  );
  const maxThighDrop: number = Math.max(
    0,
    wristReachY - shoulderAboveHip - 0.02,
  );
  const segmentShare: number | undefined = half
    ? undefined
    : Math.min(
        1,
        body.measure.hand / (2 * body.measure.thigh),
        maxThighDrop / body.measure.thigh,
      );
  // The arm travels to knee contact. Its planned fingers must already
  // be open when the raised thigh first passes them at the end of the
  // step back (Jeannerod 1984, hand shaping during transport).
  const handDown: ReturnType<typeof prepareMotionClock> = prepareMotionClock(
    clock,
    reach,
    contact,
  );
  const handUp: ReturnType<typeof prepareMotionClock> | undefined =
    firstUp === undefined
      ? undefined
      : prepareMotionClock(clock, firstUp.name, "end");
  const armEnd: number = firstUp === undefined
    ? clock.time("settled")
    : duration;
  const armSpan: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: clock.time(reach),
    ready: clock.time(contact),
    relax: firstUp === undefined ? armEnd : clock.time(firstUp.name),
    end: armEnd,
  };
  function lowered(t: number): number {
    // A held key needs no interpolation, as in Godot Animation::_interpolate
    // (scene/resources/animation.cpp), where a stopped transition reads its key.
    if (t < armSpan.ready) return handDown.progress(t);
    if (handUp === undefined || t < armSpan.relax) return 1;
    return 1 - handUp.progress(t);
  }
  const arms: IAutoMovieMotionHumanArmPlanned.ITogether =
    humanArmPlannedTogether(context.handover, true, context.tempo);
  function hand(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive {
    const angles: ReturnType<typeof prepareHumanArmAnglesAngles> =
      prepareHumanArmAnglesAngles(side);
    return braceOnThigh(
      context,
      side,
      angles(context.entry.pose),
      duration,
      lowered,
      armSpan,
      arms,
      true,
      "surface",
      segmentShare,
      scope.returning === undefined ? undefined : angles(scope.returning),
    );
  }

  // The hands open onto the thighs as the palms come to them, as the crouch's
  // do: a relaxed hand's curled fingers would go into the thigh it lies on,
  // and the flat hand's thumb, which projects past the palm, is turned on
  // its metacarpal until it clears the palm's plane, as a palm laid on the
  // floor's is (`bendFloorHand`).
  function open(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive {
    return prepareBendFloorHand(
      body,
      context.entry.posture,
      side,
      duration,
      // The planned arm already blends its entry fingers into the shaped
      // hand by the reach weight. Only the release needs a weighted shape.
      (t: number): number =>
        t >= armSpan.start && t < armSpan.ready ? 1 : lowered(t),
    );
  }

  return { hand, open };
}
