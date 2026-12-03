import type { IAutoMovieMotionFrameTargetAimed } from "./IAutoMovieMotionFrameTargetAimed";
import type { IAutoMovieMotionFrameTargetBetween } from "./IAutoMovieMotionFrameTargetBetween";
import type { IAutoMovieMotionFrameTargetHeld } from "./IAutoMovieMotionFrameTargetHeld";
import type { IAutoMovieMotionFrameTargetLink } from "./IAutoMovieMotionFrameTargetLink";
import type { IAutoMovieMotionFrameTargetMirror } from "./IAutoMovieMotionFrameTargetMirror";
import type { IAutoMovieMotionFrameTargetOffset } from "./IAutoMovieMotionFrameTargetOffset";
import type { IAutoMovieMotionFrameTargetPlace } from "./IAutoMovieMotionFrameTargetPlace";
import type { IAutoMovieMotionFrameTargetRing } from "./IAutoMovieMotionFrameTargetRing";
import type { IAutoMovieMotionFrameTargetRoot } from "./IAutoMovieMotionFrameTargetRoot";
import type { IAutoMovieMotionFrameTargetSegment } from "./IAutoMovieMotionFrameTargetSegment";
import type { IAutoMovieMotionFrameTargetSite } from "./IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionFrameTargetSurface } from "./IAutoMovieMotionFrameTargetSurface";
import type { IAutoMovieMotionFrameTargetSurfacePatch } from "./IAutoMovieMotionFrameTargetSurfacePatch";
import type { IAutoMovieMotionFrameTargetTurn } from "./IAutoMovieMotionFrameTargetTurn";
import type { IAutoMovieMotionFrameTargetWorld } from "./IAutoMovieMotionFrameTargetWorld";
import type { IAutoMovieMotionFrameTargetWorn } from "./IAutoMovieMotionFrameTargetWorn";

/**
 * A frame an action is directed at, named by what it is attached to and read at
 * the sampled second: the world, an entity's root, a site on an entity (an
 * affordance, a contact site, a body region), a link of an entity's rig (a
 * bone), an offset from another target, another target's reflection in a
 * mirror, a default place, the surface under a point, a prop a hand holds, or
 * a point of a prop a body wears.
 *
 * A frame target is a reference, never a copied value: when the thing it names
 * moves, the frame read at a later second moves with it. The entity may be any
 * placed thing (a performer, a prop, a vehicle, an animal), so a human law and
 * a non-human one read frames the same way. A frame's origin is the contact
 * point; its +Y is the outward normal of the surface there, and its +X follows
 * the site's own convention (for an affordance, `AutoMovieAffordanceKind`'s).
 */
export type IAutoMovieMotionFrameTarget =
  | IAutoMovieMotionFrameTargetWorld
  | IAutoMovieMotionFrameTargetRoot
  | IAutoMovieMotionFrameTargetSite
  | IAutoMovieMotionFrameTargetLink
  | IAutoMovieMotionFrameTargetSegment
  | IAutoMovieMotionFrameTargetOffset
  | IAutoMovieMotionFrameTargetSurfacePatch<
      IAutoMovieMotionFrameTarget,
      IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre
    >
  | IAutoMovieMotionFrameTargetMirror
  | IAutoMovieMotionFrameTargetTurn
  | IAutoMovieMotionFrameTargetBetween
  | IAutoMovieMotionFrameTargetAimed
  | IAutoMovieMotionFrameTargetPlace
  | IAutoMovieMotionFrameTargetRing
  | IAutoMovieMotionFrameTargetSurface
  | IAutoMovieMotionFrameTargetHeld
  | IAutoMovieMotionFrameTargetWorn;

/** The variants of {@link IAutoMovieMotionFrameTarget}. */
export namespace IAutoMovieMotionFrameTarget {
  /**
   * The targets any entity reader resolves without a human owner: the world, a
   * root, a site, a link, a point along a link, and offsets and reflections of
   * these. The engine's frame reader takes only this subset; the human frame
   * owner resolves a place, a surface, a held prop and a worn prop to one of
   * these first.
   */
  export type IEntity =
    | IAutoMovieMotionFrameTargetWorld
    | IAutoMovieMotionFrameTargetRoot
    | IAutoMovieMotionFrameTargetSite
    | IAutoMovieMotionFrameTargetLink
    | IAutoMovieMotionFrameTargetSegment
    | IAutoMovieMotionFrameTargetOffset<IEntity>
    | IAutoMovieMotionFrameTargetSurfacePatch<IEntity>
    | IAutoMovieMotionFrameTargetMirror<IEntity>
    | IAutoMovieMotionFrameTargetTurn<IEntity>;
}
