import type { IAutoMovieAffordance } from "../model/IAutoMovieAffordance";

/**
 * A contact frame carried by a link: an affordance anchored to the link that
 * moves it instead of to the model's root.
 *
 * `affordance` keeps every field and convention of `IAutoMovieAffordance` (`+Y`
 * out of the contact, line contacts along `+X`, grip, aperture, symmetry and
 * seat flags), with its frame read in `link`'s frame. A site never moves by
 * itself: an articulated part's travel is the joint of its link, so a door's
 * handle is a site on the leaf link and turns with the hinge joint.
 */
export interface IAutoMovieSite<
  Link extends string = string,
  Site extends string = string,
> {
  /** The site's id, unique within the entity; equal to its affordance's id. */
  id: Site;

  /** The link that carries it. */
  link: Link;

  /** The contact, framed in the link's frame. */
  affordance: IAutoMovieAffordance<Site>;
}
