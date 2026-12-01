import {
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineFilm } from "../AutoMovieEngineFilm";

/*
 * The clip's root at `t`, folded through the node's staged placement.
 */
export function rootVelocityOfWorldRootAt(
  node: IAutoMovieSceneNode,
  clip: IAutoMovieMotion,
  t: number,
): IAutoMovieVector3 {
  return AutoMovieEngineFilm.foldRoot(node.transform, AutoMovieEngineMotionSampling.sampleRoot(clip, t)).translation;
}
