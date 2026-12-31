import type { AutoMoviePropRelationKind } from "./AutoMoviePropRelationKind";
import type { IAutoMoviePropRelationFreedom } from "./IAutoMoviePropRelationFreedom";
import type { IAutoMoviePropRelationTarget } from "./IAutoMoviePropRelationTarget";

/**
 * What a prop claims about where it sits, as one typed relation.
 *
 * The six kinds are the contact semantics the architecture graph can answer
 * for, and each one restricts which targets it accepts:
 *
 * - `"in-space"`: the prop is contained by a logical space (`space` target).
 * - `"on-support"`: it rests on a support patch or any contact of another prop
 *   (`surface` or `prop-affordance` target).
 * - `"against-boundary"`: it stands against a wall, floor, or ceiling separation
 *   (`boundary` target).
 * - `"fill-opening"`: it is the leaf, sash, or gate filling a passage cut through
 *   a boundary (`opening` target).
 * - `"attached"`: it is fixed to a building element or to any contact of
 *   another prop (`element` or `prop-affordance` target).
 * - `"suspended"`: it hangs from a building element or from any contact of
 *   another prop (`element` or `prop-affordance` target).
 *
 * Three kinds have geometry measurements when usable target geometry exists.
 * `"on-support"` compares the world occupancy underside with finite probes of a
 * support patch or of a contact's face, line or point, refusing a gap or no
 * overlapping probe. A contact's kind is a label and restricts nothing. `"in-space"` checks eight box corners against the space
 * subtree's union; a subtree without stated volume imposes no restriction, and
 * non-convex gaps between corners can remain unseen. `"fill-opening"` checks
 * occupancy inside the filling element's rest-pose world AABB with 1e-9 m
 * slack; an absent fill/model or unresolved rest transform skips that
 * measurement, so this is not a general reveal-fit proof.
 *
 * `"attached"` and `"suspended"` measure where {@link site} on the prop meets
 * the cited contact. Without a site, and for `"against-boundary"`, only the
 * citation is checked. An optional boundary face does not change that path. Even
 * measured support is a finite proxy test: thin edge intersections and relief
 * between probes can remain unread, unresolved or edge-on faces are skipped,
 * and extreme derived nonfinite gaps are not independently refused by the
 * comparisons. These relations do not solve attachment dynamics or continuous
 * collision.
 *
 * The placement check refuses incompatible target kinds, missing targets,
 * ambiguous environment or prop registry identities, self-prop affordances,
 * building citations outside the occupied environment
 * and prop-contact cycles. Nested building and affordance identity uniqueness
 * depends on their owners' admission; building-list presence and affordance
 * lookup here do not independently reject every duplicate nested id.
 */
export interface IAutoMoviePropRelation {
  /** Which contact semantics this relation asserts. */
  kind: AutoMoviePropRelationKind;

  /** The stable spatial, element, or affordance id the relation cites. */
  target: IAutoMoviePropRelationTarget;

  /**
   * Resolve `target.prop` or `target.environment` as one literal entry id in
   * the layout that declares this prop, separately for each occurrence.
   * Child names within that target stay unchanged. A missing local entry
   * cannot resolve to an object outside the layout. Omit for an absolute id.
   */
  local?: true;

  /**
   * The prop's own affordance that meets the cited one, for `"attached"` and
   * `"suspended"` to another prop. An attached prop's frame coincides with the
   * cited frame but for {@link free}; a suspended prop's point lies on the cited
   * point. The turn of a suspended prop is the one that its place states. A body of
   * a staging that hangs by a loose joint finds its own.
   */
  site?: string;

  /** The motion an attached prop's {@link site} keeps; none when absent. */
  free?: IAutoMoviePropRelationFreedom;
}
