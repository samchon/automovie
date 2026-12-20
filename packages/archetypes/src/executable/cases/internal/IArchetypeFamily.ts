import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration, IAutoMovieModelPublication } from "@automovie/interface";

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

  /**
   * Other forms of the same family that read dimensions the default form does
   * not, by name: a horse in harness reads its breeching. The default form is
   * still checked on its own; a dimension must move the body in one form.
   */
  alternatives?: Readonly<Record<string, IArchetypeFamily["create"]>>;

  /**
   * Whether an alternative form's read model states a range that excludes a
   * value of a dimension, so the form refuses it by its own contract and the
   * dimension is checked in the forms that admit it.
   */
  excludes?: (form: string, dimension: string, value: number) => boolean;

  /**
   * What else a model's published dimensions decide, read through the family's
   * own consumer: a swing's seat, a door's hinge resistance. Absent when the
   * model alone shows every dimension.
   */
  consumers?: (compiler: AutoMovieCompiler, publication: IAutoMovieModelPublication) => unknown;

  /**
   * The dimensions the family declares as records that shape no part: the
   * model publishes each, and none of them may change the body.
   */
  records?: readonly string[];

  /** The band of each dimension an author may fix. */
  BANDS: Readonly<Record<string, IAutoMovieModelBand>>;
}
