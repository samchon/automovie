import type { IAutoMovieAffordance } from "../../model/IAutoMovieAffordance";
import type { IAutoMovieTransform } from "./IAutoMovieTransform";

/**
 * Data and callback contracts shared by the AffordanceSupportContacts
 * operations.
 */
export namespace IAutoMovieAffordanceSupportContacts {
  /**
   * The world-space support contacts of a site: the corners of its surface carried
   * through the frame of the site and the parent's world transform.
   *
   * A placed crate is stable when its center of mass projects inside these
   * contacts' hull and topples when it overhangs. The object supplies its own
   * authored support face for the same judgment as a floor or table surface.
   *
   * The scale of `parentWorld` is applied. The site states its surface in metres of
   * the parent, so the scale of its own frame is not read. A site that touches at a
   * point or along a line has no contacts.
   */
  export interface IProps {
    /** The site whose surface bears or stands. */
    affordance: IAutoMovieAffordance;

    /** The owning model's root in world space. */
    parentWorld: IAutoMovieTransform;
  }
}
