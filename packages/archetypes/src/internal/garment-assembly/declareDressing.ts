import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
} from "@automovie/interface";

import type { AutoMovieArchetypeDressing } from "../../models/garment/AutoMovieArchetypeDressing";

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
