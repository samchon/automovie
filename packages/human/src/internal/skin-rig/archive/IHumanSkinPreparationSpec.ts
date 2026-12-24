import type { IAutoMovieHumanParameters } from "@automovie/interface";

/**
 * The complete input of one captured skin before any surface exists: one
 * person's parameters, the accuracy of the drawn skin and the static preparation
 * flags. Everything preparation also reads derives from this document, so its
 * content keys the published archive without running construction.
 *
 * The capture host posts this document to the local preparation endpoint and
 * the preparation child rebuilds the derived inputs from it. Embedded
 * parameters keep the identity honest: an edit invalidates the cache even when
 * the module that declared the person is not itself the input.
 */
export interface IHumanSkinPreparationSpec {
  /** Revision key identifying the shape input, as `IPrepareHumanSkinOptions.revision`. */
  revision: string;

  /** Skeleton id published in `skeleton.id`, as `IPrepareHumanSkinOptions.skeletonId`. */
  skeletonId?: string;

  /** The person's measurements and authored appearance. */
  parameters: IAutoMovieHumanParameters;

  /**
   * Greatest error of a point of the drawn skin that is allowed, metres, as
   * `IPrepareHumanSkinOptions.accuracy`.
   */
  accuracy?: number;

  /** Bake and resolve skin contact. */
  contact?: boolean;

  /**
   * Include the F64 material-coordinate chart in the encoded archive.
   * Defaults to `true`; set to `false` for draw-only archives that never call
   * `coordinate()`, `locate()`, or self-contact region measurement.
   */
  includeCoordinates?: boolean;
}
