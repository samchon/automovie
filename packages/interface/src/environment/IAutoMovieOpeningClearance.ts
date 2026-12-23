import type { IAutoMovieOpeningClearanceBounds } from "./IAutoMovieOpeningClearanceBounds";
import type { IAutoMovieOpeningClearanceExact } from "./IAutoMovieOpeningClearanceExact";

/**
 * Where one opening panel's travel meets one staged set piece.
 *
 * `environmentOpeningClearance` in `engine` reports one finding per panel and
 * staged piece that meet. It refuses nothing, because a production may never
 * open the leaf that far. Compare {@link IExact.blockedAt} with the travel the
 * beats play, then move the piece, limit the swing or record that the leaf
 * never opens that far.
 *
 * A finding is exact when the panel turns about a vertical world axis or slides
 * along a horizontal one, and bounds-based otherwise.
 *
 * @todo Waits for the engine's one joint family with couplings between
 *   coordinates. Then those joints replace this type, and a named state is a
 *   set of joint values.
 */
export type IAutoMovieOpeningClearance =
  | IAutoMovieOpeningClearanceExact
  | IAutoMovieOpeningClearanceBounds;
/** The pairing every opening clearance finding reports. */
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
}
