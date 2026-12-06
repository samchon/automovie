import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The interval colliders cover along an axis: the lowest and highest
 * projections of their union onto it, so an object's middle along the
 * vertical is the mean of the two.
 * Parameter axis: A unit direction.
 * Returns: The reader of the low and high projections, metres along the axis
 * from the world origin, at the placed colliders.
 */
export function prepareHumanGraspSpan(
  axis: IAutoMovieVector3,
): (
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => readonly [number, number] {
  return (
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): readonly [number, number] => {
    let lo: number = Infinity;
    let hi: number = -Infinity;
    for (const c of colliders) {
      const [low, high]: readonly [number, number] =
        AutoMovieEnginePhysics.preparePhysicalShapeSpan(c.shape)(c.frame, axis);
      lo = Math.min(lo, low);
      hi = Math.max(hi, high);
    }
    return [lo, hi];
  };
}
