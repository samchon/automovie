import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanContactFreedomAcross } from "../../internal/contact-freedom/humanContactFreedomAcross";
import type { Turned } from "./Turned";

/**
 * The asked rotation swung on the shortest arc so its view of a hand-frame
 * line turns toward the hand's, the angle between the swung and the asked
 * view brought within [from, to] degrees. Where the hand's view coincides
 * with the asked one and a least angle is asked, the line swings about the
 * first direction across it, so the result is still a function of its
 * inputs alone.
 */
export function prepareBetween(
  line: IAutoMovieVector3,
  from: number,
  to: number,
): Turned {
  const [across]: [IAutoMovieVector3, IAutoMovieVector3] =
    humanContactFreedomAcross(line);
  return (
    asked: IAutoMovieQuaternion,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    const centre: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      asked,
      line,
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hand,
      line,
    );
    const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      centre,
      toward,
    );
    const sine: number = AutoMovieEngineVector3.length(cross);
    const angle: number =
      (Math.atan2(sine, AutoMovieEngineVector3.dot(centre, toward)) * 180) /
      Math.PI;
    const clamped: number = Math.min(to, Math.max(from, angle));
    if (clamped === 0) return asked;
    const axis: IAutoMovieVector3 =
      sine < 1e-12
        ? AutoMovieEngineQuaternion.rotateVector(asked, across)
        : AutoMovieEngineVector3.scale(cross, 1 / sine);
    return AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(axis)(clamped),
      asked,
    );
  };
}
