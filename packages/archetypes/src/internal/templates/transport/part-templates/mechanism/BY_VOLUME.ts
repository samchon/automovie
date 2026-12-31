import type { IAutoMoviePartLeaf } from "@automovie/interface";

/** The weight of a solid whose volume alone decides its part in the published mass of a whole. */
export const BY_VOLUME: Readonly<{ weight: IAutoMoviePartLeaf.IAllocatedWeight }> = {
  weight: { type: "allocated" },
};
