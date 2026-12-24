import type { IAutoMovieMotionFrameTargetAgainst } from "./IAutoMovieMotionFrameTargetAgainst";
import type { IAutoMovieMotionFrameTargetAimed } from "./IAutoMovieMotionFrameTargetAimed";
import type { IAutoMovieMotionFrameTargetBetween } from "./IAutoMovieMotionFrameTargetBetween";
import type { IAutoMovieMotionFrameTargetCentre } from "./IAutoMovieMotionFrameTargetCentre";
import type { IAutoMovieMotionFrameTargetExtended } from "./IAutoMovieMotionFrameTargetExtended";
import type { IAutoMovieMotionFrameTargetHeld } from "./IAutoMovieMotionFrameTargetHeld";
import type { IAutoMovieMotionFrameTargetKept } from "./IAutoMovieMotionFrameTargetKept";
import type { IAutoMovieMotionFrameTargetLink } from "./IAutoMovieMotionFrameTargetLink";
import type { IAutoMovieMotionFrameTargetMeeting } from "./IAutoMovieMotionFrameTargetMeeting";
import type { IAutoMovieMotionFrameTargetMirror } from "./IAutoMovieMotionFrameTargetMirror";
import type { IAutoMovieMotionFrameTargetOffset } from "./IAutoMovieMotionFrameTargetOffset";
import type { IAutoMovieMotionFrameTargetPalmSection } from "./IAutoMovieMotionFrameTargetPalmSection";
import type { IAutoMovieMotionFrameTargetPlace } from "./IAutoMovieMotionFrameTargetPlace";
import type { IAutoMovieMotionFrameTargetProportional } from "./IAutoMovieMotionFrameTargetProportional";
import type { IAutoMovieMotionFrameTargetRestSite } from "./IAutoMovieMotionFrameTargetRestSite";
import type { IAutoMovieMotionFrameTargetRing } from "./IAutoMovieMotionFrameTargetRing";
import type { IAutoMovieMotionFrameTargetRoot } from "./IAutoMovieMotionFrameTargetRoot";
import type { IAutoMovieMotionFrameTargetScattered } from "./IAutoMovieMotionFrameTargetScattered";
import type { IAutoMovieMotionFrameTargetSegment } from "./IAutoMovieMotionFrameTargetSegment";
import type { IAutoMovieMotionFrameTargetSegmentSkin } from "./IAutoMovieMotionFrameTargetSegmentSkin";
import type { IAutoMovieMotionFrameTargetSite } from "./IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionFrameTargetStack } from "./IAutoMovieMotionFrameTargetStack";
import type { IAutoMovieMotionFrameTargetStation } from "./IAutoMovieMotionFrameTargetStation";
import type { IAutoMovieMotionFrameTargetString } from "./IAutoMovieMotionFrameTargetString";
import type { IAutoMovieMotionFrameTargetSurface } from "./IAutoMovieMotionFrameTargetSurface";
import type { IAutoMovieMotionFrameTargetSurfacePatch } from "./IAutoMovieMotionFrameTargetSurfacePatch";
import type { IAutoMovieMotionFrameTargetTurn } from "./IAutoMovieMotionFrameTargetTurn";
import type { IAutoMovieMotionFrameTargetWithin } from "./IAutoMovieMotionFrameTargetWithin";
import type { IAutoMovieMotionFrameTargetWorld } from "./IAutoMovieMotionFrameTargetWorld";
import type { IAutoMovieMotionFrameTargetWorn } from "./IAutoMovieMotionFrameTargetWorn";

/**
 * A frame an action is directed at, named by what it is attached to and read at
 * the sampled second: the world, an entity's root, a ball's centre, a site on an entity (an
 * affordance, a contact site, a body region), a link of an entity's rig (a
 * bone), an offset from another target, another target's reflection in a
 * mirror, a default place, the surface under a point, a prop a hand holds, a
 * point of a prop a body wears, a place at the performer's own proportions, a
 * seeded offset from another target, the point of a line a limb stretches to,
 * where the performer stands to use a site, a playing place on an instrument's
 * string, a contact several performers share, or a place another performer's
 * action names.
 *
 * A frame target is a reference, never a copied value: when the thing it names
 * moves, the frame read at a later second moves with it. The entity may be any
 * placed thing (a performer, a prop, a vehicle, an animal), so a human law and
 * a non-human one read frames the same way. A frame's origin is the contact
 * point; its +Y is the outward normal of the surface there, and its +X follows
 * the site's own convention (for an affordance, `AutoMovieAffordanceKind`'s).
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export type IAutoMovieMotionFrameTarget =
  | IAutoMovieMotionFrameTargetWorld
  | IAutoMovieMotionFrameTargetRoot
  | IAutoMovieMotionFrameTargetCentre
  | IAutoMovieMotionFrameTargetSite
  | IAutoMovieMotionFrameTargetLink
  | IAutoMovieMotionFrameTargetSegment
  | IAutoMovieMotionFrameTargetKept
  | IAutoMovieMotionFrameTargetOffset
  | IAutoMovieMotionFrameTargetSurfacePatch<
      IAutoMovieMotionFrameTarget,
      IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre
    >
  | IAutoMovieMotionFrameTargetMirror
  | IAutoMovieMotionFrameTargetTurn
  | IAutoMovieMotionFrameTargetBetween
  | IAutoMovieMotionFrameTargetAimed
  | IAutoMovieMotionFrameTargetExtended
  | IAutoMovieMotionFrameTargetPlace
  | IAutoMovieMotionFrameTargetRestSite
  | IAutoMovieMotionFrameTargetPalmSection
  | IAutoMovieMotionFrameTargetSegmentSkin
  | IAutoMovieMotionFrameTargetStack
  | IAutoMovieMotionFrameTargetRing
  | IAutoMovieMotionFrameTargetSurface
  | IAutoMovieMotionFrameTargetHeld
  | IAutoMovieMotionFrameTargetWorn
  | IAutoMovieMotionFrameTargetProportional
  | IAutoMovieMotionFrameTargetScattered
  | IAutoMovieMotionFrameTargetStation
  | IAutoMovieMotionFrameTargetString
  | IAutoMovieMotionFrameTargetMeeting
  | IAutoMovieMotionFrameTargetAgainst
  | IAutoMovieMotionFrameTargetWithin;

/** The variants of {@link IAutoMovieMotionFrameTarget}. */
export namespace IAutoMovieMotionFrameTarget {
  /**
   * The targets any entity reader resolves without a human owner: the world, a
   * root, a site, a link, a point along a link, and offsets and reflections of
   * these. The engine's frame reader takes only this subset; the human frame
   * owner resolves a place, a surface, a held prop and a worn prop to one of
   * these first, as well as a link's lower face and a share of a depth, which
   * depend on the pose the operation is entered in.
   */
  export type IEntity =
    | IAutoMovieMotionFrameTargetWorld
    | IAutoMovieMotionFrameTargetRoot
    | IAutoMovieMotionFrameTargetSite
    | IAutoMovieMotionFrameTargetLink
    | IAutoMovieMotionFrameTargetSegment<IAutoMovieMotionFrameTargetSegment.Face>
    | IAutoMovieMotionFrameTargetOffset<IEntity>
    | IAutoMovieMotionFrameTargetSurfacePatch<
        IEntity,
        IEntity,
        | IAutoMovieMotionFrameTargetSurfacePatch.IOffset
        | IAutoMovieMotionFrameTargetSurfacePatch.INearest<IEntity>
      >
    | IAutoMovieMotionFrameTargetMirror<IEntity>
    | IAutoMovieMotionFrameTargetTurn<IEntity>;
}
