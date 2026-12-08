import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootOffsetBody } from "../foot-support/IHumanFootOffsetBody";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { PrepareHumanFootPointPoint } from "./PrepareHumanFootPointPoint";
import { readHumanFootPointAt } from "./readHumanFootPointAt";

/**
 * Prepare a sole point whose body, socket and toe flexion remain fixed.
 *
 * @param body The socket's body.
 * @param side The foot.
 * @param point The socket to place.
 * @returns The stage of the toe flexion, degrees, zero when absent. Its reader
 * of foot placement yields the same world point as `point`.
 */
export function prepareHumanFootPoint(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  point: PrepareHumanFootPointPoint,
): (
  toes?: number,
) => (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3 {
  const offset = prepareHumanFootOffset(body, side, point);
  return (toes: number = 0) => {
    const local: IAutoMovieVector3 = offset(toes);
    return (foot: IAutoMovieMotionHumanFoot.IPlacement): IAutoMovieVector3 =>
      readHumanFootPointAt(local, foot);
  };
}
