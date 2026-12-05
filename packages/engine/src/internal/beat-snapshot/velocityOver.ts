import {
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareRootVelocityOfWorldRootAt } from "./prepareRootVelocityOfWorldRootAt";

/**
 * Difference of the world root over `[t0, t1]`; zero for an empty window.
 */
export function velocityOver(
  node: IAutoMovieSceneNode,
  clip: IAutoMovieMotion,
  t0: number,
  t1: number,
): IAutoMovieVector3 {
  const span: number = t1 - t0;
  if (span <= 0) return { x: 0, y: 0, z: 0 };
  const rootAt: (t: number) => IAutoMovieVector3 =
    prepareRootVelocityOfWorldRootAt(node, clip);
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(rootAt(t1), rootAt(t0)),
    1 / span,
  );
}
