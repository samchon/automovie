import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanEnsemblePlaces,
} from "@automovie/interface";

import type { Refuse } from "./Refuse";

/** Expand an ensemble's places input to its tagged form, or refuse. */
export function normalizePlaces(
  input: IAutoMovieMotionHumanEnsemble.IInput,
  refuse: Refuse,
): IAutoMovieMotionHumanEnsemblePlaces {
  const places: IAutoMovieMotionHumanEnsemble.IPlacesInput | undefined =
    input.places;
  if (places === undefined)
    return refuse(
      "places",
      undefined,
      "an ensemble needs a formation or places",
      "give a formation or places",
    );
  if (typeof places === "function")
    return {
      type: "rule",
      read: (index: number): IAutoMovieMotionHumanEnsemble.IPlace =>
        places.call(input, index),
    };
  // A bare list is the list shorthand; a list declares no tag.
  return "type" in places ? places : { type: "list", values: places };
}
