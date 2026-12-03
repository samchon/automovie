/**
 * A logical space of a built environment, the only target an `in-space`
 * relation accepts.
 *
 * A space is a region with no frame, so `propAnchorFrame` answers `null`; the
 * placement pass tests box corners against stated cells or shells throughout
 * its subtree.
 */
export interface IAutoMoviePropRelationTargetSpace {
  /** Selects a logical-space target. */
  kind: "space";

  /** Id of exactly one built environment staged with the shot. */
  environment: string;

  /** Id of an entry in that environment's `spaces` list. */
  space: string;
}
