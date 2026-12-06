import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWarpRoot,
} from "@automovie/interface";

import { AutoMovieEngineMotionWarp } from "../../../motion/AutoMovieEngineMotionWarp";

/** Bind the root warp's window, translation and rotation readers. */
export function prepareMotionWarpRoot(
  warp: IAutoMovieWarpRoot.IWarp,
): (root: IAutoMovieTransform, t: number) => IAutoMovieTransform {
  if (warp.end <= warp.start)
    return (): never => {
    throw new Error("A root warp window moves forward");
  };
  const weightAt: (t: number) => number =
    AutoMovieEngineMotionWarp.prepareShare(warp.start, warp.end);
  const apply: (
    point: IAutoMovieVector3,
    weight: number,
  ) => IAutoMovieVector3 = AutoMovieEngineMotionWarp.prepareApply(warp);
  const rotate: (
    rotation: IAutoMovieQuaternion,
    weight: number,
  ) => IAutoMovieQuaternion = AutoMovieEngineMotionWarp.prepareRotate(warp);
  return (root: IAutoMovieTransform, t: number): IAutoMovieTransform => {
    const weight: number = weightAt(t);
    return {
      translation: apply(root.translation, weight),
      rotation: rotate(root.rotation, weight),
      scale: root.scale,
    };
  };
}
