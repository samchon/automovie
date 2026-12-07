import {
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";

import { foldRoot } from "./foldRoot";
import { prepareSampleRoot } from "../keyframes/motionSampling";

/**
 * Prepare the clip's root at `t`, folded through the node's staged placement.
 */
export function prepareRootVelocityOfWorldRootAt(
  node: IAutoMovieSceneNode,
  clip: IAutoMovieMotion,
): (t: number) => IAutoMovieVector3 {
  const rootAt: ReturnType<typeof prepareSampleRoot> =
    prepareSampleRoot(clip);
  return (t: number): IAutoMovieVector3 =>
    foldRoot(node.transform, rootAt(t)).translation;
}
