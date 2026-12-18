import type { IAutoMovieModelShape } from "@automovie/interface";

/** A shape whose form depends on nothing but itself. */
export type ModelOwnShape = Exclude<
  IAutoMovieModelShape,
  {
    type:
      | "strut"
      | "plate"
      | "oval"
      | "strap"
      | "drape"
      | "foliage"
      | "skin"
      | "assembly";
  }
>;
