import type { IAutoMovieModelAnchor } from "@automovie/interface";
import type { ITackForm } from "./ITackForm";

/**
 * A place in the model's axes from the centre of the hindquarters' rounded end,
 * metres, at the height of the point of buttock.
 */
export function placeTackRump(
  offset: NonNullable<ITackForm.Bound<IAutoMovieModelAnchor>["offset"]> = {},
): ITackForm.Bound<IAutoMovieModelAnchor> {
  return {
    part: "hindquarters",
    station: { at: 1 },
    axes: "model",
    offset,
  };
}
