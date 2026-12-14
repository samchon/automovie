import {
  AutoMovieCoreMotionChain,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STRAIGHT } from "../STRAIGHT";

/**
 * Close the pair toward the world-space pole direction when supplied.
 *
 * Otherwise rotate the parent's local `bend` into world space. A pole on
 * the target axis defines no bend plane and yields `null`.
 */
export function prepareBend(
  pair: readonly [IAutoMovieMotionChain.ILink, IAutoMovieMotionChain.ILink],
  bend: IAutoMovieVector3,
  point: IAutoMovieVector3,
): (
  guides: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
  parent: IAutoMovieRigidTransform,
  root: IAutoMovieVector3,
  target: IAutoMovieVector3,
  bendDirection?: IAutoMovieVector3,
) => readonly IAutoMovieQuaternion[] | null {
  const reach: ReturnType<typeof AutoMovieCoreMotionChain.prepareReach> =
    AutoMovieCoreMotionChain.prepareReach({
      chain: [...pair],
      point,
      solver: { type: "twoBone" },
    });
  return (
    guides: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
    parent: IAutoMovieRigidTransform,
    root: IAutoMovieVector3,
    target: IAutoMovieVector3,
    bendDirection?: IAutoMovieVector3,
  ): readonly IAutoMovieQuaternion[] | null => {
    const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      target,
      root,
    );
    const side: IAutoMovieVector3 = bendDirection ??
      AutoMovieCoreQuaternion.rotateVector(parent.rotation, bend);
    const squared: number = AutoMovieCoreVector3.dot(line, line);
    if (
      squared === 0 ||
      AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.subtract(
          side,
          AutoMovieCoreVector3.scale(
            line,
            AutoMovieCoreVector3.dot(side, line) / squared,
          ),
        ),
      ) <=
        STRAIGHT * AutoMovieCoreVector3.length(side)
    )
      return null;
    return reach({
      base: [...guides],
      parent,
      target,
      pole: AutoMovieCoreVector3.add(root, side),
    }).rotations;
  };
}
