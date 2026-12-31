import type { IAutoMovieGarmentFabric } from "../../garment/IAutoMovieGarmentFabric";

/**
 * A flexible sheet, loose or held by the rigid rest of the model.
 *
 * A held sheet follows its supports without moving them. Its areal density
 * and thickness come from the part's own mass and shape.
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

  /**
   * Bounds for every panel of the final, scaled sheet over the entire motion.
   *
   * These bounds limit the diameter of each triangle at rest, including
   * diagonals. Omit when only an estimate of the cell size is possible.
   */
  readonly accuracy?: IAutoMovieModelYieldSheet.ISurfaceAccuracy;

  /** The axis of the part's own frame that the warp runs along. */
  readonly along: "x" | "y" | "z";

  /**
   * Ids of the declaration's sites where the sheet is fast to the rigid rest.
   * An empty list leaves it loose.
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

export namespace IAutoMovieModelYieldSheet {
  /** Upper bounds for linear interpolation of deformed material positions. */
  export interface ISurfaceAccuracy {
    /**
     * Maximum local tensile force per metre of rest width, N/m, in any
     * direction. Include seams, inertia and contact loads.
     *
     * @minimum 0
     */
    readonly traction: number;

    /**
     * Maximum relative extension per unit traction, m/N. In every material
     * direction, stretch must stay at or below 1 + compliance × traction,
     * including shear, coupling and preload. Zero means inextensible.
     *
     * @minimum 0
     */
    readonly compliance: number;

    /**
     * Maximum change in the derivative of deformed position per metre
     * along any straight rest segment within a panel, 1/m. Include changes
     * in length and direction. Omit to rely on the stretch bound alone.
     *
     * @minimum 0
     */
    readonly tangentVariation?: number;

    /**
     * Maximum position error in metres apart from interpolation within
     * triangles. Include vertex motion, attachment, solving and rounding
     * for every mesh up to the allowed diameter.
     *
     * @minimum 0
     */
    readonly nodalError: number;
  }
}
