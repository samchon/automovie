import type { IAutoMovieOpeningClearanceBounds } from "./IAutoMovieOpeningClearanceBounds";
import type { IAutoMovieOpeningClearanceExact } from "./IAutoMovieOpeningClearanceExact";

/**
 * Where the travel of one opening's leaf meets one placed thing.
 *
 * There is one for each leaf and thing that meet. It refuses nothing, because a
 * production may never open the leaf that far. Compare
 * {@link IAutoMovieOpeningClearanceExact.blockedAt} with the travel that is played,
 * then move the thing or limit the swing.
 *
 * It is exact where the leaf hangs from the frame of the opening and turns about a
 * vertical world axis or slides along a horizontal one. Any other leaf, such as one
 * that hangs from another leaf, is judged by boxes.
 */
export type IAutoMovieOpeningClearance =
  | IAutoMovieOpeningClearanceExact
  | IAutoMovieOpeningClearanceBounds;
/** The pairing every opening clearance finding reports. */
export namespace IAutoMovieOpeningClearance {
  /** The building, opening, leaf and placed thing that meet. */
  export interface IBase {
    /** Id of the building record holding the opening. */
    building: string;

    /** Opening id inside that building. */
    opening: string;

    /** Id of the leaf's panel in that opening's operation. */
    panel: string;

    /** The placed thing that the leaf meets. */
    node: string;
  }
}
