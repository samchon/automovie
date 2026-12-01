import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import { turnHumanPlacement } from "./turnHumanPlacement";

/*
 * A foot's place part of the way through a step: a pivot foot turns about its
 * ball on the floor, a foot of a turning stance circles its centre, and any
 * other moves straight, lifted by the clearance when it steps and not at all
 * when it is dragged.
 */
export function swingHumanShuffleFoot(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
  feet: readonly IHumanShuffleFeet[],
  side: AutoMovieHumanSide,
  index: number,
  share: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  const start: IAutoMovieMotionHumanFoot.IPlacement = feet[index]![side];
  const end: IAutoMovieMotionHumanFoot.IPlacement = feet[index + 1]![side];
  if (side === shuffle.pivot)
    return humanFootPivot(
      body,
      side,
      { type: "socket", socket: "ball" },
      prepareHumanFootPoint(body, side, "ball")(start),
      humanFootHeading(start.rotation) + shuffle.turn * share,
      humanFootPitch(start.rotation),
    );
  const circles: boolean =
    shuffle.turn !== 0 && !(shuffle.swap && index === shuffle.count - 1);
  const swung: IAutoMovieMotionHumanFoot.IPlacement = circles
    ? turnHumanPlacement(
        start,
        feet[index + 1]!.centre!,
        shuffle.turn * share,
        AutoMovieEngineVector3.scale(shuffle.travel, share),
      )
    : {
        ankle: AutoMovieEngineVector3.lerp(start.ankle, end.ankle, share),
        rotation: AutoMovieEngineQuaternion.slerp(
          start.rotation,
          end.rotation,
          share,
        ),
      };
  const rise: number =
    side !== shuffle.first && shuffle.drag ? 0 : shuffle.clearance;
  return {
    ankle: {
      ...swung.ankle,
      y:
        start.ankle.y +
        (end.ankle.y - start.ankle.y) * share +
        4 * rise * share * (1 - share),
    },
    rotation: swung.rotation,
  };
}
