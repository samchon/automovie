import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { prepareHumanFrame as prepareFloorFrame } from "../../floor-support/crawl/prepareHumanFrame";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import type { IHumanFramePrepared } from "../../stair-contact/IHumanFramePrepared";

/** Copy an authored floor origin and prepare its orientation and frame reads. */
export function prepareHumanReferenceFloor(
  origin: IAutoMovieVector3,
  yaw: number,
): IAutoMovieMotionHumanFrame.IFloor {
  const prepared: IHumanFramePrepared = prepareFloorFrame({ origin, yaw });
  return {
    origin: { x: origin.x, y: origin.y, z: origin.z },
    yaw,
    forward: humanFrameForward(yaw),
    turn: humanFrameTurn(yaw),
    point: (
      local: IAutoMovieVector3,
      at?: IAutoMovieVector3,
    ): IAutoMovieVector3 => prepared.point(local, at),
    local: (world: IAutoMovieVector3): IAutoMovieVector3 =>
      prepared.local(world),
    direction: (local: IAutoMovieVector3): IAutoMovieVector3 =>
      prepared.direction(local),
  };
}
