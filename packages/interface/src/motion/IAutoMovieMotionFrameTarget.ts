import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanTarget } from "./IAutoMovieMotionHumanTarget";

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
  | IAutoMovieMotionFrameTarget.IWorld
  | IAutoMovieMotionFrameTarget.IRoot
  | IAutoMovieMotionFrameTarget.ISite
  | IAutoMovieMotionFrameTarget.ILink
  | IAutoMovieMotionFrameTarget.ISegment
  | IAutoMovieMotionFrameTarget.IOffset
  | IAutoMovieMotionFrameTarget.IMirror
  | IAutoMovieMotionFrameTarget.IPlace
  | IAutoMovieMotionFrameTarget.ISurface
  | IAutoMovieMotionFrameTarget.IHeld
  | IAutoMovieMotionFrameTarget.IWorn;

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
    | IWorld
    | IRoot
    | ISite
    | ILink
    | ISegment
    | IOffset<IEntity>
    | IMirror<IEntity>;

  /** A fixed world frame. */
  export interface IWorld {
    /** The variant. */
    type: "world";

    /** The frame, world metres. */
    transform: IAutoMovieRigidTransform;
  }

  /**
   * An entity's root frame: a performer's posture root turned by its yaw, pitch
   * and roll, or a prop's, a vehicle's or an animal's placed frame.
   */
  export interface IRoot {
    /** The variant. */
    type: "root";

    /** The entity's subject; the acting performer when absent. */
    entity?: string;
  }

  /**
   * A site on an entity: a prop's affordance, a contact site, or a performer's
   * body region (a touch site such as `face`, `chest` or `rightPalm`).
   */
  export interface ISite {
    /** The variant. */
    type: "site";

    /** The entity's subject; the acting performer when absent. */
    entity?: string;

    /** The affordance id, contact id or touch site id. */
    site: string;
  }

  /**
   * A link of an entity's rig: a humanoid bone, or a link of any articulated
   * rig.
   */
  export interface ILink {
    /** The variant. */
    type: "link";

    /** The entity's subject; the acting performer when absent. */
    entity?: string;

    /** The link id: an `AutoMovieHumanoidBone` for a performer. */
    link: string;
  }

  /**
   * A point along a link of an entity's rig: on its axis, or on its collider's
   * surface on one face. A hand laid on a thigh half a hand above the knee, or
   * on the front of the other upper arm, names its place this way.
   */
  export interface ISegment {
    /** The variant. */
    type: "segment";

    /** The entity's subject; the acting performer when absent. */
    entity?: string;

    /** The link id: an `AutoMovieHumanoidBone` for a performer. */
    link: string;

    /**
     * The share along the link, 0 at its joint and 1 at its child's joint (its
     * tip for a terminal link).
     */
    share: number;

    /**
     * The face the point lies on, in the link's frame: `front` along its +Z,
     * `back` along -Z, `left` along +X, `right` along -X. With a face the
     * origin is on the link's collider surface there, +Y the outward surface
     * normal; on the link's axis, +Y the link's own, when absent.
     */
    face?: "front" | "back" | "left" | "right";
  }

  /** A frame fixed relative to another target's frame. */
  export interface IOffset<Of = IAutoMovieMotionFrameTarget> {
    /** The variant. */
    type: "offset";

    /** The target the transform is taken from. */
    of: Of;

    /**
     * The offset, metres: in `of`'s frame, or in world axes at its origin
     * (`axes`).
     */
    transform: IAutoMovieRigidTransform;

    /**
     * The axes the transform is in. `of` (the default) applies it in `of`'s
     * frame. `world` applies its translation along the world axes from `of`'s
     * origin and composes its rotation after `of`'s rotation: a lift straight
     * up from a tilted prop, a setback above a mark, a hang below a shoulder.
     */
    axes?: "of" | "world";
  }

  /**
   * Another target's frame seen in a mirror: reflected in the plane through
   * the mirror target's origin, square to its +Y (a mirror site's outward
   * normal), both read at the same second, so a face's reflection a gaze is
   * aimed at moves with the face and with the glass.
   *
   * The origin is reflected. The axes are reflected too and then the X axis
   * is negated again, so the frame stays a proper rotation: a reflection
   * alone would turn a right-handed frame left-handed. Its +Y and +Z are the
   * reflections of the original's.
   */
  export interface IMirror<Of = IAutoMovieMotionFrameTarget> {
    /** The variant. */
    type: "mirror";

    /** The target whose reflection is read. */
    of: Of;

    /** The mirror: its origin on the plane, its +Y the plane's normal. */
    plane: Of;
  }

  /** A default place in the acting performer's proportions. */
  export interface IPlace {
    /** The variant. */
    type: "place";

    /** The place. */
    name: IAutoMovieMotionHumanTarget.Name;

    /**
     * The side a place by one arm is taken on; the place's own, or the midline,
     * when absent.
     */
    side?: AutoMovieHumanSide;

    /**
     * The limb a sided place is taken for: `arm` places a hand, `leg` a foot
     * (a leg's `hang` puts the foot below its hip, the knee slightly flexed).
     * `arm` when absent.
     */
    limb?: "arm" | "leg";
  }

  /**
   * The support surface under a world point: the frame at the point where the
   * point's vertical meets the floor, terrain or deck, its +Y the surface's
   * normal.
   */
  export interface ISurface {
    /** The variant. */
    type: "surface";

    /** The point whose vertical meets the surface, world metres. */
    under: IAutoMovieVector3;
  }

  /** A held prop's frame, read from the holding hand and its custody offset. */
  export interface IHeld {
    /** The variant. */
    type: "held";

    /** The prop's subject. */
    prop: string;
  }

  /**
   * A point of a worn prop (a glove's pocket, a strapped shield's boss, a
   * helmet's brow), read from the wearing bone and the prop's wear offset, so
   * the frame moves with the segment that wears it.
   */
  export interface IWorn {
    /** The variant. */
    type: "worn";

    /** The worn prop's subject. */
    prop: string;

    /** The prop's site (an affordance or point); its origin when absent. */
    site?: string;
  }
}
