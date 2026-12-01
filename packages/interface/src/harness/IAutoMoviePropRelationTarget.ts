import type { IAutoMoviePropRelationTargetBoundary } from "./IAutoMoviePropRelationTargetBoundary";
import type { IAutoMoviePropRelationTargetElement } from "./IAutoMoviePropRelationTargetElement";
import type { IAutoMoviePropRelationTargetOpening } from "./IAutoMoviePropRelationTargetOpening";
import type { IAutoMoviePropRelationTargetPropAffordance } from "./IAutoMoviePropRelationTargetPropAffordance";
import type { IAutoMoviePropRelationTargetSpace } from "./IAutoMoviePropRelationTargetSpace";
import type { IAutoMoviePropRelationTargetSurface } from "./IAutoMoviePropRelationTargetSurface";

/**
 * What a placement relation points at.
 *
 * Every arm cites an existing stable id rather than restating geometry: a built
 * environment owns its spaces, elements, boundaries, openings and support
 * surfaces, and another prop spec owns its affordances.
 * `validatePropPlacements` accepts only the target kinds the relation kind
 * admits (see {@link IAutoMoviePropRelation}), refuses an environment id that
 * names no or several environments, an id missing from that environment's list,
 * and a building target outside the environment of the prop's `in-space`
 * relation. `propAnchorFrame` turns a target into a world frame, answering
 * `null` for a `space` and for any target it cannot find.
 */
export type IAutoMoviePropRelationTarget =
  | IAutoMoviePropRelationTargetSpace
  | IAutoMoviePropRelationTargetElement
  | IAutoMoviePropRelationTargetBoundary
  | IAutoMoviePropRelationTargetOpening
  | IAutoMoviePropRelationTargetSurface
  | IAutoMoviePropRelationTargetPropAffordance;
