import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairWitness } from "./IHumanHairWitness";

/** Where hair lies, which way it runs and how light it is, read by place. */
export interface IHumanHairField {
  /**
   * Find the hair nearest to a place that may lie on one card with a hair.
   *
   * @param point Place, figure metres.
   * @param side Side of the parts that the hair grows on.
   * @param along Unit direction of the hair. Hair that runs across it is passed over.
   * @returns Null where no such hair lies.
   */
  readonly find: (
    point: AutoMovieVector3Tuple, side: number, along: AutoMovieVector3Tuple,
  ) => IHumanHairWitness | null;
}
