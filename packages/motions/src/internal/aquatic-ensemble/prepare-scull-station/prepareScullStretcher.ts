import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import type { IScullStretcher as IPrepareScullStationScullStretcher } from "./IScullStretcher";
import { STRETCHER_TURN as PREPARE_SCULL_STATION_STRETCHER_TURN } from "./STRETCHER_TURN";

/** Turn the foot along the stretcher's +X and place its sole ball on it. */
export function prepareScullStretcher(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  point: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
) => IPrepareScullStationScullStretcher {
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
  return (
    point: IAutoMovieVector3,
    turn: IAutoMovieQuaternion,
  ): IPrepareScullStationScullStretcher => {
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      turn,
      PREPARE_SCULL_STATION_STRETCHER_TURN,
    );
    return {
      rotation,
      contact: { ...ball },
      ankle: AutoMovieCoreVector3.subtract(
        point,
        AutoMovieCoreQuaternion.rotateVector(rotation, ball),
      ),
    };
  };
}
