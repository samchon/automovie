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

import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootRotation } from "./prepareHumanFootRotation";
import type { PrepareHumanFootPivotPivot } from "./PrepareHumanFootPivotPivot";

/**
 * Prepare rigid sole geometry for repeated pitch trials under one fixed
 * heading, toe flexion, roll and default contact. An explicit contact changes
 * only the translation under that same prepared geometry.
 * Parameter body: The body owning the sole socket.
 * Parameter side: The foot.
 * Parameter pivot: Which socket stays fixed.
 * Returns: The stage of the socket's fixed world position, metres, the fixed
 * foot heading, degrees about +Y, the fixed toe flexion, degrees, zero when
 * absent, and the fixed foot roll, degrees, zero when absent. Its reader of
 * pitch in degrees, positive toes up, gives pivot's placement; an explicit
 * world contact replaces only the default position under the same fixed
 * rotation/socket preparation.
 */
export function prepareHumanFootPivot(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  pivot: PrepareHumanFootPivotPivot,
): (
  at: IAutoMovieVector3,
  heading: number,
  toes?: number,
  roll?: number,
) => (
  pitch: number,
  contact?: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const offset = prepareHumanFootOffset(body, side, pivot);
  return (
    at: IAutoMovieVector3,
    heading: number,
    toes: number = 0,
    roll: number = 0,
  ) => {
    const turned: (pitch: number) => IAutoMovieQuaternion =
      prepareHumanFootRotation(heading, roll);
    const local: IAutoMovieVector3 = offset(toes);
    return (
      pitch: number,
      contact: IAutoMovieVector3 = at,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      const r: IAutoMovieQuaternion = turned(pitch);
      return {
        ankle: AutoMovieEngineVector3.subtract(
          contact,
          AutoMovieEngineQuaternion.rotateVector(r, local),
        ),
        rotation: r,
      };
    };
  };
}
