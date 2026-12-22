import type { IAutoMovieGarmentFabric } from "../../garment/IAutoMovieGarmentFabric";

/**
 * A limp part held by the rigid rest of the model, such as the cloth of a tote
 * bag below its handles or the tail of a hair tie.
 *
 * A hand grips the rigid rest, so the sheet follows the prop and never moves the
 * hand. Its areal density and thickness come from the part's own mass and shape.
 */
export interface IAutoMovieModelYieldSheet {
  /** The variant's tag. */
  readonly type: "sheet";

  /** The measured stiffnesses of the material. */
  readonly fabric: Pick<
    IAutoMovieGarmentFabric,
    "warp" | "weft" | "shear" | "bending" | "damping"
  >;

  /** The axis of the part's own frame that the warp runs along. */
  readonly along: "x" | "y" | "z";

  /**
   * Ids of the declaration's sites where the sheet is fast to the rigid rest.
   *
   * @minItems 1
   */
  readonly held: readonly string[];

  /** The publication or test, and what it measured. */
  readonly source: string;
}
