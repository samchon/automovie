import type { IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

/** A published size, or the middle of a published range. */
export function middling(figure: IAutoMovieModelBand | IAutoMovieModelValue): number {
  return "value" in figure ? figure.value : 0.5 * (figure.minimum + figure.maximum);
}
