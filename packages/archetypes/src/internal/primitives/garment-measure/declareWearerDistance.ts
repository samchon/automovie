import type { IAutoMovieGarmentWearerDistance } from "@automovie/interface";

/** Read the distance between two named wearer joint centres. */
export function declareWearerDistance(
  from: string,
  to: string,
): IAutoMovieGarmentWearerDistance {
  return { type: "wearerDistance", from, to };
}
