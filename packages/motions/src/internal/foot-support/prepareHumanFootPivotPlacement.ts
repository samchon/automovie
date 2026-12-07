import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { HumanFootRotation } from "./HumanFootRotation";
import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";

/**
 * The foot placed by pivoting about a sole point fixed on the floor.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter pivot: Which sole point stays on the floor.
 * Returns: The reader of the foot's placement from where that point is, world
 * metres, the foot's heading, degrees, the pitch, degrees, positive toes up,
 * the toe joint flexion, degrees, zero when absent, and the foot roll,
 * degrees, zero when absent.
 */
export function prepareHumanFootPivotPlacement(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  pivot: IAutoMovieMotionHumanFoot.IPivotPoint,
): (
  at: IAutoMovieVector3,
  heading: number,
  pitch: number,
  toes?: number,
  roll?: number,
) => IAutoMovieMotionHumanFoot.IPlacement {
  let local: (toes?: number) => IAutoMovieVector3;
  switch (pivot.type) {
    case "socket":
      local = prepareHumanFootOffset(body, side, pivot.socket);
      break;
    case "offset": {
      const offset: IAutoMovieVector3 = pivot.offset;
      local = (): IAutoMovieVector3 => offset;
      break;
    }
    default:
      local = (): IAutoMovieVector3 => {
        throw new Error("A foot pivot needs a socket or an ankle-local offset");
      };
  }
  return (
    at: IAutoMovieVector3,
    heading: number,
    pitch: number,
    toes: number = 0,
    roll: number = 0,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    const r: IAutoMovieQuaternion = HumanFootRotation(heading, pitch, roll);
    return {
      ankle: AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineQuaternion.rotateVector(r, local(toes)),
      ),
      rotation: r,
    };
  };
}
