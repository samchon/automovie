import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { motionHumanChannel } from "../internal/motionHumanChannel";
import { travelHumanCurve } from "./travelHumanCurve";

/*
 * How far a joint's own tracks can turn it over a span, radians: three angles
 * turn it by no more than their sum, at most the square root of three times
 * their vector's length (Cauchy and Schwarz). A weight blends along one arc of
 * at most half a turn. An aim or a level has a live target, so it is not
 * bounded.
 */
export function travelHumanJoint(
  span: IHumanTravelSpan,
  bone: AutoMovieHumanoidBone,
): number {
  let turn: number = 0;
  for (const track of span.tracks) {
    if (track.to < span.from || span.to < track.from) continue;
    if (
      track.type === "posture" &&
      track.channels.includes(motionHumanChannel(bone))
    )
      return Infinity;
    if (track.type === "aim" && track.bones.includes(bone)) return Infinity;
    if (track.type === "level" && track.bone === bone) return Infinity;
    if (track.type !== "joint" || track.bone !== bone) continue;
    turn +=
      (Math.sqrt(3) *
        Math.PI *
        travelHumanCurve(track.angles, span.from, span.to)) /
        180 +
      Math.PI *
        ((track.weight === undefined
          ? 0
          : travelHumanCurve(track.weight, span.from, span.to)) +
          (track.mask === undefined
            ? 0
            : travelHumanCurve(track.mask, span.from, span.to)));
  }
  return turn;
}
