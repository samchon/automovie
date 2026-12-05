import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieEffector,
  IAutoMovieMotionChain,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { ILeggedSwingFoldBound } from "./ILeggedSwingFoldBound";

/**
 * A fold on a chain of four or five freely turning links at its next-to-last
 * link with a flexion axis; none otherwise.
 */
export function bindLeggedSwingFold(
  chain: readonly IAutoMovieMotionChain.ILink[],
  fold: IAutoMovieEffector.ISwingFold,
): ILeggedSwingFoldBound | null {
  const index: number = chain.findIndex(
    (joint: IAutoMovieMotionChain.ILink): boolean => joint.link === fold.link,
  );
  const axis: IAutoMovieVector3 | undefined = chain[index]?.axes?.flexion;
  const length: number =
    axis === undefined ? 0 : AutoMovieEngineVector3.length(axis);
  if (
    (chain.length !== 4 && chain.length !== 5) ||
    index !== chain.length - 2 ||
    axis === undefined ||
    !Number.isFinite(length) ||
    !(length > 0) ||
    (fold.direction !== 1 && fold.direction !== -1) ||
    chain.some(
      (joint: IAutoMovieMotionChain.ILink): boolean =>
        joint.limit.type !== "free",
    )
  )
    return null;
  return {
    index,
    axis: AutoMovieEngineVector3.scale(axis, 1 / length),
    direction: fold.direction,
  };
}
