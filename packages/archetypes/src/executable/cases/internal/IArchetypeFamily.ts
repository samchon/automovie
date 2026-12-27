import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/**
 * One public family as the sweep calls it: the producer and the bands of the
 * dimensions it states.
 */
export interface IArchetypeFamily {
  /** The family's own producer. */
  create: (
    params?: Record<string, unknown>,
    seed?: number,
  ) => IAutoMovieModelDeclaration;

  /** The band of each dimension an author may fix. */
  BANDS: Readonly<Record<string, IAutoMovieModelBand>>;
}
