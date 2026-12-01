import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import { mirrorHumanPlacement } from "./mirrorHumanPlacement";
import { turnHumanPlacement } from "./turnHumanPlacement";

/*
 * One step of a stance, closed form: each foot's place is turned about the
 * pivot's ball (or the middle of the two ankles) and moved. On a last step that
 * changes lead each foot lands on the mirror, across the facing through the
 * stance's middle, of the other foot's place. The first step sets an airborne
 * entry foot down at the height the other foot bears at.
 */
export function stepHumanShuffle(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
  feet: IHumanShuffleFeet,
  index: number,
): IHumanShuffleFeet {
  const centre: IAutoMovieVector3 =
    shuffle.pivot === undefined
      ? AutoMovieEngineVector3.lerp(feet.left.ankle, feet.right.ankle, 0.5)
      : prepareHumanFootPoint(body, shuffle.pivot, "ball")(feet[shuffle.pivot]);
  const mirrored: boolean = shuffle.swap && index === shuffle.count - 1;
  const [left, right] = (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanFoot.IPlacement => {
      const from: IAutoMovieMotionHumanFoot.IPlacement = mirrored
        ? mirrorHumanPlacement(
            feet[side === "left" ? "right" : "left"],
            centre,
            AutoMovieEngineVector3.fromHeading(
              shuffle.yaw + shuffle.turn * index,
            ),
          )
        : feet[side];
      const landed: IAutoMovieMotionHumanFoot.IPlacement =
        side === shuffle.pivot
          ? humanFootPivot(
              body,
              side,
              { type: "socket", socket: "ball" },
              centre,
              humanFootHeading(from.rotation) + shuffle.turn,
              humanFootPitch(from.rotation),
            )
          : turnHumanPlacement(from, centre, shuffle.turn, shuffle.travel);
      return index === 0 && side === shuffle.airborne && shuffle.bearing
        ? {
            ankle: {
              ...landed.ankle,
              y: shuffle.entry[side === "left" ? "right" : "left"].ankle.y,
            },
            rotation: landed.rotation,
          }
        : landed;
    },
  );
  return { left: left!, right: right!, centre };
}
