import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePlantChain,
} from "@automovie/interface";

import type { IHumanLimbTravel } from "./IHumanLimbTravel";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { travelHumanJoint } from "./travelHumanJoint";
import { travelHumanLimb } from "./travelHumanLimb";
import { travelHumanRoot } from "./travelHumanRoot";

/*
 * How far a bone can move over a span: its parent's travel, the turn of its own
 * joint and the lever its parent's turn has on it, or its limb's closing where
 * a limb track closes it. The motion bound of an articulated chain (fcl
 * ae86ecde, `tbv_motion_bound_visitor-inl.h`, BSD-3; Zhang, Redon, Lee and Kim
 * 2007).
 */
export function travelHumanBone(
  span: IHumanTravelSpan,
  bone: AutoMovieHumanoidBone,
): IHumanTravel {
  const closing: IAutoMovieMotionHumanPreparedLimb | undefined = span.tracks
    .filter(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): track is IAutoMovieMotionHumanPreparedLimb =>
        track.type === "limb" &&
        track.from <= span.to &&
        span.from <= track.to,
    )
    .filter((track: IAutoMovieMotionHumanPreparedLimb): boolean => {
      const own: IAutoMoviePlantChain = span.body.chains[track.limb]!.chain;
      return own.upper === bone || own.lower === bone || own.effector === bone;
    })
    .at(-1);
  if (closing !== undefined) {
    const own: IAutoMoviePlantChain = span.body.chains[closing.limb]!.chain;
    const hung: IHumanTravel = travelHumanBone(
      span,
      span.body.chains[closing.limb]!.parent!,
    );
    const limb: IHumanLimbTravel = travelHumanLimb(span, closing, {
      place:
        hung.place +
        hung.turn *
          AutoMovieEngineVector3.length(
            span.body.chains[closing.limb]!.upperTranslation,
          ),
      turn: hung.turn,
    });
    return own.upper === bone
      ? limb.upper
      : own.lower === bone
        ? limb.lower
        : limb.end;
  }
  const own: IAutoMovieBone = span.body.bones[AutoMovieEngineBoneIndex[bone]]!;
  const parent: IHumanTravel =
    own.parent === null
      ? travelHumanRoot(span)
      : travelHumanBone(span, own.parent);
  return {
    place:
      parent.place +
      parent.turn * AutoMovieEngineVector3.length(own.rest.translation),
    turn: parent.turn + travelHumanJoint(span, bone),
  };
}
