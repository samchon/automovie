import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
} from "@automovie/interface";

import type { AutoMovieArchetypeDressing } from "../../../primitives/garment/AutoMovieArchetypeDressing";

/** Flatten ordered layer groups into one dressing declaration without changing any layer. */
export function declareDressing(
  location: IAutoMovieCompilerLocation | undefined,
  { layers, ...stack }: AutoMovieArchetypeDressing.IStack,
): IAutoMovieDressing {
  return {
    ...stack,
    type: "dressing",
    location,
    layers: layers.flatMap((group) => group),
  };
}
