import type { IAutoMovieModelAnchor } from "@automovie/interface";

/**
 * A place in the model's axes from the centre of the hindquarters' rounded end,
 * metres, at the height of the point of buttock.
 */
export function placeEquineRump(
  offset: NonNullable<IAutoMovieModelAnchor["offset"]> = {},
): IAutoMovieModelAnchor {
  return {
    part: "hindquarters",
    station: { at: 1 },
    axes: "model",
    offset,
  };
}
