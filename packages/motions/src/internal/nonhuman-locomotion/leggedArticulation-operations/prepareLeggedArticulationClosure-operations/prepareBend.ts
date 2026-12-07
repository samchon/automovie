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
 * The first two links of a chain from guides onto a target for a point of the
 * second, by the two-link closed form bent toward end, a direction in the
 * frame carrying the pair; none when that direction lies along the line to the
 * target.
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
