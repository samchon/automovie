import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanContactFreedomCone } from "../../internal/contact-freedom/prepareHumanContactFreedomCone";
import type { Turned } from "./Turned";

/**
 * The asked rotation swung, on the shortest arc, so its view of a hand-frame
 * direction turns toward the hand's, no further than a bound, degrees.
 */
export function prepareSwung(
  direction: IAutoMovieVector3,
  bound: number,
): Turned {
  const cone: ReturnType<typeof prepareHumanContactFreedomCone> =
    prepareHumanContactFreedomCone(bound);
  return (
    asked: IAutoMovieQuaternion,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    const from: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      asked,
      direction,
    );
    const to: IAutoMovieVector3 = cone(
      from,
      AutoMovieCoreQuaternion.rotateVector(hand, direction),
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(from, to);
    const sine: number = AutoMovieCoreVector3.length(axis);
    if (sine < 1e-12) return asked;
    const angle: number =
      (Math.atan2(sine, AutoMovieCoreVector3.dot(from, to)) * 180) / Math.PI;
    return AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.prepareAxisAngle(
        AutoMovieCoreVector3.scale(axis, 1 / sine),
      )(angle),
      asked,
    );
  };
}
