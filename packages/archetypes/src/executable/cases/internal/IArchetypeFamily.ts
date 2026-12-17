import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

/**
 * One public family as the sweep calls it: the producer and the bands of the
 * dimensions it states.
 */
export interface IArchetypeFamily {
  /** The family's own producer. */
  create: (
    params?: Record<string, unknown>,
    seed?: number,
  ) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>;

  /**
   * What else a model's published dimensions decide, read through the family's
   * own consumer: a swing's seat, a door's hinge resistance. Absent when the
   * model alone shows every dimension.
   */
  consumers?: (model: AutoMovieArchetype) => unknown;

  /** The band of each dimension an author may fix. */
  BANDS: Readonly<Record<string, IAutoMovieModelBand>>;
}
