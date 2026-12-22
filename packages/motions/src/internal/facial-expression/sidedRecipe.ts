import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
} from "@automovie/interface";

import type { IFacialSided } from "./IFacialSided";

/**
 * Write a sided face on the chosen side, naming the channels of each side.
 *
 * @param name What the face shows, for its findings.
 * @param side The leading side, the person's own.
 * @param shape The weights of the leading side, the other side and the middle.
 * @returns The recipe.
 */
export function sidedRecipe(
  name: string,
  side: AutoMovieHumanSide,
  shape: IFacialSided,
): IAutoMovieExpressionRecipe {
  const leading: string = side === "left" ? "Left" : "Right";
  const following: string = side === "left" ? "Right" : "Left";
  return {
    name,
    bases: [],
    // Object.entries widens the closed stems of the shape to strings.
    channels: Object.fromEntries([
      ...Object.entries(shape.leading).map(([key, value]) => [key + leading, value]),
      ...Object.entries(shape.following).map(([key, value]) => [key + following, value]),
      ...Object.entries(shape.central),
    ]) as IAutoMovieExpressionRecipe["channels"],
  };
}
