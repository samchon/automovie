import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mirrorHumanPlacement } from "../../action-preparation/mirrorHumanPlacement";
import { prepareTurnHumanPlacement } from "../../action-preparation/prepareTurnHumanPlacement";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { humanFootPitch } from "../../foot-support/humanFootPitch";
import { prepareHumanFootPivotPlacement } from "../../foot-support/prepareHumanFootPivotPlacement";
import type { IHumanShuffle } from "../IHumanShuffle";
import type { IFoot } from "./IFoot";

/**
 * One foot's landings.
 */
export function prepareFoot(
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
