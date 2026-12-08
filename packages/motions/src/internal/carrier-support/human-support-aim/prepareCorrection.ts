import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSupportAim,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICorrection as IHumanSupportAimCorrection } from "./ICorrection";

/**
 * The correction a carry asks of an aim.
 * Parameter aim: The aim.
 * Returns: A reader of the yaw and the rise from the carried line to the
 * wanted one, for the support's carry since the act's start.
 */
export function prepareCorrection(
  aim: IAutoMovieMotionHumanSupportAim.IAim,
): (carry: IAutoMovieMotionHumanSupportCarry.ICarry) => IHumanSupportAimCorrection {
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    aim.target,
    aim.pivot,
  );
  function yaw(v: IAutoMovieVector3): number {
    return (Math.atan2(v.x, v.z) * 180) / Math.PI;
  }
  function rise(v: IAutoMovieVector3): number {
    return (Math.atan2(v.y, Math.hypot(v.x, v.z)) * 180) / Math.PI;
  }
  return (
    carry: IAutoMovieMotionHumanSupportCarry.ICarry,
  ): IHumanSupportAimCorrection => {
    const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      carry.turn,
      line,
    );
    const wanted: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      aim.target,
      carry.point(aim.pivot),
    );
    const turn: number = yaw(wanted) - yaw(carried);
    return {
      yaw: turn - 360 * Math.round(turn / 360),
      pitch: rise(wanted) - rise(carried),
    };
  };
}
