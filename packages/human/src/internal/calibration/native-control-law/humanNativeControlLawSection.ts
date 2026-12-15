import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

/**
 * Transform a complete planar original by positive directional scale and centre translation.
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
