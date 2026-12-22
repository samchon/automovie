import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

/**
 * The complete input of one captured skin before any surface exists: one
 * person's parameters, the eye and mouth piece chord and the static preparation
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
   * Stand on the joints that the package's body is drawn on, so the skin is the
   * drawing itself. The parameters then place only the joints that the drawing
   * leaves out (`standHumanDrawing`).
   */
  drawn?: boolean;

  /** The eye and mouth piece tessellation chord in metres. */
  piecesChord: number;

  /** Optional registered jaw observations in the realized mouth's figure frame. */
  jaw?: IAutoMovieHumanPreparedSkinJaw.IRegistration;

  /** Bake and resolve skin contact. */
  contact?: boolean;

  /**
   * Include the F64 material-coordinate chart in the encoded archive.
   * Defaults to `true`; set to `false` for draw-only archives that never call
   * `coordinate()`, `locate()`, or self-contact region measurement.
   */
  includeCoordinates?: boolean;
}
