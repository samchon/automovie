import {
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineBeat } from "../../film/AutoMovieEngineBeat";

/**
 * Prepare the clip's root at `t`, folded through the node's staged placement.
 */
export function prepareRootVelocityOfWorldRootAt(
  node: IAutoMovieSceneNode,
  clip: IAutoMovieMotion,
): (t: number) => IAutoMovieVector3 {
  const rootAt: ReturnType<typeof AutoMovieEngineMotionSampling.prepareSampleRoot> =
    AutoMovieEngineMotionSampling.prepareSampleRoot(clip);
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineBeat.foldRoot(node.transform, rootAt(t)).translation;
}
