/**
 * Where one opening panel's travel meets one staged set piece.
 *
 * `environmentOpeningClearance` in `engine` reports one finding per panel and
 * staged piece that meet, and refuses nothing, because a production may never
 * open the leaf that far. Compare {@link IExact.blockedAt} with the travel the
 * beats play, then move the piece, limit the swing or record that the leaf
 * never opens that far.
 *
 * A finding is exact when the panel turns about a vertical world axis or slides
 * along a horizontal one, and bounds-based otherwise.
 */
export type IAutoMovieOpeningClearance =
  | IAutoMovieOpeningClearance.IExact
  | IAutoMovieOpeningClearance.IBounds;
export namespace IAutoMovieOpeningClearance {
  /** The building, opening, panel and staged piece one finding pairs. */
  export interface IBase {
    /** Id of the building record holding the opening. */
    building: string;

    /** Opening id inside that building. */
    opening: string;

    /** Panel id inside that opening's operation. */
    panel: string;

    /** The staged node of the piece the panel meets. */
    node: string;
  }

  /**
   * A meeting measured exactly over the leaf's own sweep.
   *
   * A revolute panel about a vertical world axis sweeps its leaf about the
   * hinge between the leaf's base and top, and a prismatic panel along a
   * horizontal world axis slides its leaf across the plan. The piece is its
   * rest extent through its staged transform, read in plan as the convex hull
   * of its eight corners over their vertical range. Touching counts as
   * meeting.
   */
  export interface IExact extends IBase {
    /** Selects the exact sweep. */
    basis: "exact";

    /**
     * The travel nearest rest at which the leaf first meets the piece: radians
     * about the panel's axis for a revolute panel, metres along its unit axis
     * for a prismatic one, signed as the panel's travel is, and `0` when the
     * leaf already meets the piece at rest. When the leaf meets the piece in
     * both directions at the same distance from rest, the positive travel is
     * given.
     */
    blockedAt: number;
  }

  /**
   * A meeting judged only by boxes, for any other panel.
   *
   * The panel's solved world sweep envelope, the box
   * `AutoMovieEngineBuiltEnvironment.openingSweepEnvelope` gives, shares at
   * least one point with the piece's world box. The boxes can meet where the
   * leaf itself never passes, so the finding is a prompt to inspect.
   */
  export interface IBounds extends IBase {
    /** Selects the box comparison. */
    basis: "bounds";

    /** No contact travel is measured by boxes. */
    blockedAt: null;
  }
}
