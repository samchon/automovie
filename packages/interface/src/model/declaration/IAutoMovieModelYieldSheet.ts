import type { IAutoMovieGarmentFabric } from "../../garment/IAutoMovieGarmentFabric";

/**
 * A limp part held by the rigid rest of the model, such as the cloth of a tote
 * bag below its handles or the tail of a hair tie.
 *
 * A hand grips the rigid rest, so the sheet follows the prop and never moves the
 * hand. Its areal density and thickness come from the part's own mass and shape.
 *
 * The part is one thin plate, or a thin wall of several that stand edge on edge, such
 * as a `loft` with `inner`: a pouch, a pocket or a net that goes round. Its shape is
 * the one without strain.
 */
export interface IAutoMovieModelYieldSheet {
  /** The variant's tag. */
  readonly type: "sheet";

  /**
   * What was measured of the material. Its bending decides how it hangs and is
   * always stated.
   *
   * Without `warp` or `weft` the sheet keeps its length along that yarn, and
   * without `shear` it keeps the angle between the yarns, as paper does. A limp
   * sheet resists stretching far more than bending, so this is close for
   * leather, film and firm cloth. Loose weaves and knits give in plane: state
   * their stiffnesses. Without `damping` the material itself loses no energy.
   */
  readonly fabric: Pick<IAutoMovieGarmentFabric, "bending"> &
    Partial<Pick<IAutoMovieGarmentFabric, "warp" | "weft" | "shear" | "damping">>;

  /** The axis of the part's own frame that the warp runs along. */
  readonly along: "x" | "y" | "z";

  /**
   * Ids of the declaration's sites where the sheet is fast to the rigid rest.
   *
   * @minItems 1
   */
  readonly held: readonly string[];

  /**
   * Ids of other parts that lie on the sheet. Each follows the place of the sheet that is
   * nearest to it at rest, such as a print, the twine and the tape of a net or a badge. One
   * that is drawn only bends with the sheet, and one with a solid of its own stays stiff.
   * Absent, none.
   */
  readonly carries?: readonly string[];

  /**
   * Share of its area that is open, as in a net. What is smaller than a mesh is not told
   * apart from the rest. Absent, 0.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly open?: number;

  /** The publication or test of each stated value, and what it measured. */
  readonly source: string;
}
