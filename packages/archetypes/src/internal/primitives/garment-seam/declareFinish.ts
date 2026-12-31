import type { IAutoMovieGarmentFinish } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";

/** Add one edge finish to the garment. */
export function declareFinish(finish: IAutoMovieGarmentFinish): AutoMovieArchetypeGarmentSeam.IPart {
  return { finishes: [finish] };
}
