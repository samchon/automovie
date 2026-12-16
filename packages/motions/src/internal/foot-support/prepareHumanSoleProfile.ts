import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { HUMAN_FOOT_SOCKETS } from "./HUMAN_FOOT_SOCKETS";
import { HumanFootOutline } from "./HumanFootOutline";

/** Prepare the three named sockets followed by the fixed outline in ankle-local metres. */
export function prepareHumanSoleProfile(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): readonly IAutoMovieVector3[] {
  const index: number = AutoMovieCoreBoneIndex[`${side}Foot`];
  const ankle: IAutoMovieVector3 = body.rest[index]!;
  return [
    ...HUMAN_FOOT_SOCKETS.map(
      (socket: IAutoMovieMotionHumanFoot.Socket): IAutoMovieVector3 =>
        prepareHumanFootOffset(body, side, socket)(),
    ),
    ...HumanFootOutline(body, side).map(
      (frame: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieVector3 =>
        AutoMovieCoreBoneIndex[frame.bone] === index
          ? frame.point
          : AutoMovieCoreVector3.add(
              AutoMovieCoreVector3.subtract(
                body.rest[AutoMovieCoreBoneIndex[frame.bone]]!,
                ankle,
              ),
              frame.point,
            ),
    ),
  ];
}
