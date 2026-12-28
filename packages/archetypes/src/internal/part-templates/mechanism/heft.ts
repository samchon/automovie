import type { IAutoMoviePartLeaf } from "@automovie/interface";

/**
 * A solid's part in the published mass of a whole that is hollow or of many materials inside.
 *
 * @param share Its estimated weight against that of the others, in any one unit.
 */
export function heft(
  share: number,
): Readonly<{ weight: IAutoMoviePartLeaf.IAllocatedWeight }> {
  return { weight: { type: "allocated", share } };
}
