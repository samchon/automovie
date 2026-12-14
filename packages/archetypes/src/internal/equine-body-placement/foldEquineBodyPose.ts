import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EQUINE_LATERAL } from "./EQUINE_LATERAL";

/**
 * Turn each joint of a chain about the lateral axis, carrying everything
 * below it.
 */
export function foldEquineBodyPose(
  chain: readonly IAutoMovieVector3[],
  turns: readonly [number, number, number, number],
): readonly IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = chain.map(
    (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p }),
  );
  turns.forEach((degrees: number, k: number): void => {
    if (degrees === 0) return;
    const rotation: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareAxisAngle(EQUINE_LATERAL)(degrees);
    const joint: IAutoMovieVector3 = points[k]!;
    for (let j: number = k + 1; j < points.length; j++)
      points[j] = AutoMovieCoreVector3.add(
        joint,
        AutoMovieCoreQuaternion.rotateVector(
          rotation,
          AutoMovieCoreVector3.subtract(points[j]!, joint),
        ),
      );
  });
  return points;
}
