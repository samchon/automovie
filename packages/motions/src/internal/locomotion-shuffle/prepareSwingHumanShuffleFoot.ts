import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootSwing } from "../../compose/internal/prepareHumanFootSwing";
import type { IHumanShuffle } from "../../compose/prepared/IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import { prepareTurnHumanPlacement } from "../action-preparation/prepareTurnHumanPlacement";

/*
 * A foot's place part of the way through a step: a pivot foot turns about its
 * ball on the floor, a foot of a turning stance circles its centre, and any
 * other moves straight, lifted by the clearance when it steps and not at all
 * when it is dragged.
 */
export function prepareSwingHumanShuffleFoot(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
  feet: readonly IHumanShuffleFeet[],
  side: AutoMovieHumanSide,
): (
  index: number,
) => (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const share: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  if (side === shuffle.pivot) {
    const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
      prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: "ball",
      });
    const ball: (
      foot: IAutoMovieMotionHumanFoot.IPlacement,
    ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "ball")();
    return (
      index: number,
    ): ((ratio: number) => IAutoMovieMotionHumanFoot.IPlacement) => {
      const from: IAutoMovieMotionHumanFoot.IPlacement = feet[index]![side];
      const point: IAutoMovieVector3 = ball(from);
      const heading: number = humanFootHeading(from.rotation);
      const pitch: number = humanFootPitch(from.rotation);
      return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement =>
        pivot(point, heading + shuffle.turn * share(ratio), pitch);
    };
  }
  const rise: number =
    side !== shuffle.first && shuffle.drag ? 0 : shuffle.clearance;
  return (
    index: number,
  ): ((ratio: number) => IAutoMovieMotionHumanFoot.IPlacement) => {
    const from: IAutoMovieMotionHumanFoot.IPlacement = feet[index]![side];
    const to: IAutoMovieMotionHumanFoot.IPlacement = feet[index + 1]![side];
    const circles: boolean =
      shuffle.turn !== 0 && !(shuffle.swap && index === shuffle.count - 1);
    if (!circles && rise > 0)
      return prepareHumanFootSwing(
        body, side, from, to, rise,
        HUMAN_FOOT_BEARING + AutoMovieEngineFilmTolerance.REFINEMENT,
      );
    const swing: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
      circles
        ? prepareCircled(shuffle, from, feet[index + 1]!.centre!)
        : prepareStraight(from, to);
    const height: number = to.ankle.y - from.ankle.y;
    return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const u: number = share(ratio);
      const swung: IAutoMovieMotionHumanFoot.IPlacement = swing(u);
      return {
        ankle: {
          ...swung.ankle,
          y: from.ankle.y + height * u + 4 * rise * u * (1 - u),
        },
        rotation: swung.rotation,
      };
    };
  };
}

/*
 * A foot's place as it circles the stance's centre.
 */
function prepareCircled(
  { turn, travel }: IHumanShuffle,
  from: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const turned: (
    turn: number,
    travel: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanFoot.IPlacement = prepareTurnHumanPlacement(
    from,
    centre,
  );
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement =>
    turned(turn * ratio, AutoMovieEngineVector3.scale(travel, ratio));
}

/*
 * A foot's place as it moves straight.
 */
function prepareStraight(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const ankle: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.ankle, to.ankle);
  const rotation: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => ({
    ankle: ankle(ratio),
    rotation: rotation(ratio),
  });
}
