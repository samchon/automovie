import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
} from "@automovie/interface";

import type { AutoMovieArchetypeDressing as Dressing } from "../../models/garment/AutoMovieArchetypeDressing";

export function declareDressing(
  location: IAutoMovieCompilerLocation | undefined,
  { layers, ...stack }: Dressing.IStack,
): IAutoMovieDressing {
  return {
    ...stack,
    type: "dressing",
    location,
    layers: layers.flatMap((group) => group),
  };
}
