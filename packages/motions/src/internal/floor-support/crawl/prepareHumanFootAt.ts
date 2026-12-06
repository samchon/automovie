import {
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

import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { prepareHumanFootRotation } from "../../foot-support/prepareHumanFootRotation";
import type {
  PrepareHumanFootAtPivot,
} from "./prepare-human-foot-at/PrepareHumanFootAtPivot";

/**
 * Prepare a foot's fixed articulation while its sole contact moves in space.
 * Parameter body: The fixed body and sole socket owner.
 * Parameter side: The foot.
 * Parameter pivot: The socket whose position varies.
 * Returns: The stage of the fixed heading, degrees about +Y, the fixed pitch,
 * degrees, positive toes up, the fixed toe flexion, degrees, zero when absent,
 * and the fixed foot roll, degrees, zero when absent. Its reader gives the
 * contact in world metres `HumanFoot.pivot`'s placement.
 */
export function prepareHumanFootAt(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pivot: PrepareHumanFootAtPivot,
): (
  heading: number,
  pitch: number,
  toes?: number,
  roll?: number,
) => (at: IAutoMovieVector3) => IAutoMovieMotionHumanFoot.IPlacement {
  const local = prepareHumanFootOffset(body, side, pivot);
  return (
    heading: number,
    pitch: number,
    toes: number = 0,
    roll: number = 0,
  ) => {
    const rotation: IAutoMovieQuaternion = prepareHumanFootRotation(
      heading,
      roll,
    )(pitch);
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      local(toes),
    );
    return (at: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement => ({
      ankle: AutoMovieEngineVector3.subtract(at, offset),
      rotation: { ...rotation },
    });
  };
}
