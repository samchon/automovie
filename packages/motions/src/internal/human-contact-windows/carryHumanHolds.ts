import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { CARRIED } from "./carry-human-holds/CARRIED";
import { captured } from "./carry-human-holds/captured";
import { framed } from "./carry-human-holds/framed";

/**
 * The holds a person's actions left, each with its holding arm in the moving
 * frame the action that took hold left it in once that action is placed, which
 * later actions carry; a prop held from the film's start keeps the standing
 * posture's, the arm riding the chest.
 *
 * The frame is the bone the action's own goal for that arm rode there (`on`). A
 * goal laid in the world names none and rides the chest: the arms hang from the
 * upper trunk, so an object held before the body follows it through a walk,
 * while the pelvis turns and sways against the chest with every step (the
 * counter rotation of gait).
 */
export function carryHumanHolds(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanSegment.IHeld[] {
  const { body } = person.performer;
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  let outgoing: IAutoMoviePose | undefined;
  const carries: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanSegment.ICarry>
  > = {};
  // Each hold that reaches the outgoing instant shares the placed pose and
  // the arm captured for its side.
  function carry(
    side: AutoMovieHumanSide,
    time: number,
  ): IAutoMovieMotionHumanSegment.ICarry {
    const terminal: boolean = Object.is(time, segment.end);
    const prepared: IAutoMovieMotionHumanSegment.ICarry | undefined = terminal
      ? carries[side]
      : undefined;
    if (prepared !== undefined) return prepared;
    const frame: AutoMovieHumanoidBone = framed(segment, side, time) ?? CARRIED;
    const pose: IAutoMoviePose =
      terminal && outgoing !== undefined
        ? outgoing
        : posed(segment.composed.read(time).posture);
    const result: IAutoMovieMotionHumanSegment.ICarry = captured(
      body,
      side,
      frame,
      pose,
    );
    if (terminal) {
      outgoing = pose;
      carries[side] = result;
    }
    return result;
  }
  return person.holds.map(
    (
      held: IAutoMovieMotionHumanSegment.IHeld,
    ): IAutoMovieMotionHumanSegment.IHeld => {
      if (held.source === undefined)
        return held.carry === undefined
          ? {
              ...held,
              carry: captured(
                body,
                held.side,
                CARRIED,
                person.standing,
              ),
            }
          : held;
      if (held.source.entry !== segment.entry) return held;
      const time: number = Math.max(held.start, segment.end);
      return {
        ...held,
        carry: carry(held.side, time),
      };
    },
  );
}
