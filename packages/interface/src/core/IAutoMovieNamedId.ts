/**
 * A stable id paired with a display name for editors.
 *
 * References resolve the id. Several items can share the same name.
 */
export interface IAutoMovieNamedId {
  /** Stable id that later references cite. */
  id: string;

  /** Display name for editors and logs; never used to resolve a reference. */
  name: string;
}
