import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";

export namespace prepareScullStation {
  /** Staging estimate for the forward lean at the catch, in degrees. */
  export const SCULL_CATCH_LEAN: number = 29;

  /** Staging estimate for the layback at extraction, in degrees. */
  export const SCULL_FINISH_LEAN: number = -13;

  /** Prepare the center of a seat measured from its front edge. */
  export function prepareScullSeatPoint(
    depth: number,
  ): (point: IAutoMovieVector3, turn: IAutoMovieQuaternion) => IAutoMovieVector3 {
    const center: IAutoMovieVector3 = { x: 0, y: 0, z: -depth / 2 };
    return (
      point: IAutoMovieVector3,
      turn: IAutoMovieQuaternion,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineQuaternion.rotateVector(turn, center),
      );
  }

  /** Turn the foot along the stretcher's +X and place its sole ball on it. */
  export function prepareScullStretcher(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (point: IAutoMovieVector3, turn: IAutoMovieQuaternion) => IScullStretcher {
    const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
    return (
      point: IAutoMovieVector3,
      turn: IAutoMovieQuaternion,
    ): IScullStretcher => {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        turn,
        STRETCHER_TURN,
      );
      return {
        rotation,
        contact: { ...ball },
        ankle: AutoMovieEngineVector3.subtract(
          point,
          AutoMovieEngineQuaternion.rotateVector(rotation, ball),
        ),
      };
    };
  }

  /** One ankle placed on its stretcher with the foot's ball bearing. */
  export interface IScullStretcher {
    ankle: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    contact: IAutoMovieVector3;
  }

  /** Rotation from the toe-facing plate axes to the foot axes. */
  const STRETCHER_TURN: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
}
