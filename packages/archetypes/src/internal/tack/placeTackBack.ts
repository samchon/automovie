import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import type { ITackForm } from "./ITackForm";

/**
 * A place in the model's axes from the equid's own site `saddle`, the top of
 * the back over the saddle's middle, metres. `z` runs ahead of it, and the
 * frame stands as the model does.
 */
export function placeTackBack(
  offset: NonNullable<ITackForm.Bound<IAutoMovieModelAnchor>["offset"]> = {},
): ITackForm.Bound<IAutoMovieModelAnchor> {
  return { part: "trunk", contact: "saddle", ...UPRIGHT, offset };
}
