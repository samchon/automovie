import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

/**
 * Transform a complete planar original by positive directional scale and centre translation.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A diagonal affine map carries every conic point and tangent while retaining its dimensionless shoulder; inputs share one physical section plane.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One point/tangent pass owns the whole conic rather than four extremes.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Source curves are transformed before realization; the increment form and identity branch preserve zero change without distant-centre cancellation.
 * @evidence contracts/development/common.md#meaningful-documentation Names the plane, units, complete controls and positive-scale premise.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear time and storage in the control count.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work An identity request borrows the whole original, including shoulders, guides and tangent owners.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returned controls belong to the invocation with no retained cache.
 */
export function humanNativeControlLawSection(
  original: IAutoMovieHumanConicSection.IChain,
  centre: AutoMovieVector2Tuple,
  delta: AutoMovieVector2Tuple,
  scale: AutoMovieVector2Tuple,
): IAutoMovieHumanConicSection.IChain {
  if (
    !scale.every((value: number): boolean => value > 0)
  )
    throw new Error("section requires a positive scale");
  if (delta[0] === 0 && delta[1] === 0 && scale[0] === 1 && scale[1] === 1)
    return original;
  return {
    guides: original.guides,
    input: {
      ...original.input,
      points: original.input.points.map(
        (point: AutoMovieVector2Tuple): AutoMovieVector2Tuple => [
          point[0] + delta[0] + (scale[0] - 1) * (point[0] - centre[0]),
          point[1] + delta[1] + (scale[1] - 1) * (point[1] - centre[1]),
        ],
      ),
      tangents: original.input.tangents.map(
        (point: AutoMovieVector2Tuple): AutoMovieVector2Tuple => [
          scale[0] * point[0],
          scale[1] * point[1],
        ],
      ),
    },
  };
}
