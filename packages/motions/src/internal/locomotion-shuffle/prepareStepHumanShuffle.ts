import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IHumanShuffle } from "../../compose/prepared/IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import { mirrorHumanPlacement } from "../action-preparation/mirrorHumanPlacement";
import { prepareTurnHumanPlacement } from "../action-preparation/prepareTurnHumanPlacement";

/*
 * One step of a stance, closed form: each foot's place is turned about the
 * pivot's ball (or the middle of the two ankles) and moved. On a last step that
 * changes lead each foot lands on the mirror, across the facing through the
 * stance's middle, of the other foot's place. The first step sets an airborne
 * entry foot down at the height the other foot bears at.
 */
export function prepareStepHumanShuffle(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
): (feet: IHumanShuffleFeet, index: number) => IHumanShuffleFeet {
  const centreOf: (feet: IHumanShuffleFeet) => IAutoMovieVector3 =
    prepareCentre(body, shuffle.pivot);
  const left: IFoot = prepareFoot(body, shuffle, "left");
  const right: IFoot = prepareFoot(body, shuffle, "right");
  return (feet: IHumanShuffleFeet, index: number): IHumanShuffleFeet => {
    const centre: IAutoMovieVector3 = centreOf(feet);
    const mirrored: boolean = shuffle.swap && index === shuffle.count - 1;
    return {
      left: left(feet.left, feet.right, centre, mirrored, index),
      right: right(feet.right, feet.left, centre, mirrored, index),
      centre,
    };
  };
}

/*
 * A foot's landing: its own place, the other foot's, the centre, whether the
 * step mirrors the stance, and the step's index.
 */
type IFoot = (
  own: IAutoMovieMotionHumanFoot.IPlacement,
  other: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
  mirrored: boolean,
  index: number,
) => IAutoMovieMotionHumanFoot.IPlacement;

/*
 * The centre a step turns about.
 */
function prepareCentre(
  body: IAutoMovieMotionHumanBody,
  pivot: AutoMovieHumanSide | undefined,
): (feet: IHumanShuffleFeet) => IAutoMovieVector3 {
  if (pivot === undefined)
    return ({ left, right }: IHumanShuffleFeet): IAutoMovieVector3 =>
      AutoMovieEngineVector3.prepareLerp(left.ankle, right.ankle)(0.5);
  const ball: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, pivot, "ball")();
  return (feet: IHumanShuffleFeet): IAutoMovieVector3 => ball(feet[pivot]);
}

/*
 * One foot's landings.
 */
function prepareFoot(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
  side: AutoMovieHumanSide,
): IFoot {
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> | undefined =
    side === shuffle.pivot
      ? prepareHumanFootPivotPlacement(body, side, {
          type: "socket",
          socket: "ball",
        })
      : undefined;
  const borne: number =
    shuffle.entry[side === "left" ? "right" : "left"].ankle.y;
  const lands: boolean = side === shuffle.airborne && shuffle.bearing;
  return (
    own: IAutoMovieMotionHumanFoot.IPlacement,
    other: IAutoMovieMotionHumanFoot.IPlacement,
    centre: IAutoMovieVector3,
    mirrored: boolean,
    index: number,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    const from: IAutoMovieMotionHumanFoot.IPlacement = mirrored
      ? mirrorHumanPlacement(
          other,
          centre,
          AutoMovieEngineVector3.fromHeading(
            shuffle.yaw + shuffle.turn * index,
          ),
        )
      : own;
    const landed: IAutoMovieMotionHumanFoot.IPlacement =
      pivot === undefined
        ? prepareTurnHumanPlacement(from, centre)(shuffle.turn, shuffle.travel)
        : pivot(
            centre,
            humanFootHeading(from.rotation) + shuffle.turn,
            humanFootPitch(from.rotation),
          );
    return index === 0 && lands
      ? { ankle: { ...landed.ankle, y: borne }, rotation: landed.rotation }
      : landed;
  };
}
