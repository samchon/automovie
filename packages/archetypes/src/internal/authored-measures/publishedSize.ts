import type { IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { bandMiddle } from "./bandMiddle";

/**
 * The size that a part takes from what is published where its author states none.
 *
 * @param figure One published value, or the band of the published ones.
 * @returns The value, or the middle of the band, in its own unit.
 */
export function publishedSize(
  figure: IAutoMovieModelBand | IAutoMovieModelValue,
): number {
  return "value" in figure ? figure.value : bandMiddle(figure);
}
