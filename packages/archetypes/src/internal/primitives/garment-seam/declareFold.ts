import type { IAutoMovieGarmentFold } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";

/** Add one pressed fold line to the garment. */
export function declareFold(fold: IAutoMovieGarmentFold): AutoMovieArchetypeGarmentSeam.IPart {
  return { folds: [fold] };
}
