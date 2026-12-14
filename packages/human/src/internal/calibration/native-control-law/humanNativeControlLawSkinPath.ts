import type { IAutoMovieViewAxis } from "@automovie/interface";

/**
 * A skin-owned attachment's entire path follows its resolved skin datum.
 */
export function humanNativeControlLawSkinPath(
  skin: IAutoMovieViewAxis.IAxis,
): IAutoMovieViewAxis.IAxis {
  return skin;
}
