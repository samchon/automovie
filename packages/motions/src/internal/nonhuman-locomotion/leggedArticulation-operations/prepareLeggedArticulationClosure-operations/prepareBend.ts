import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const reach: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach> =
    AutoMovieEngineMotionChain.prepareReach({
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
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      root,
    );
    const side: IAutoMovieVector3 = bendDirection ??
      AutoMovieEngineQuaternion.rotateVector(parent.rotation, bend);
    const squared: number = AutoMovieEngineVector3.dot(line, line);
    if (
      squared === 0 ||
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          side,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(side, line) / squared,
          ),
        ),
      ) <=
        STRAIGHT * AutoMovieEngineVector3.length(side)
    )
      return null;
    return reach({
      base: [...guides],
      parent,
      target,
      pole: AutoMovieEngineVector3.add(root, side),
    }).rotations;
  };
}
