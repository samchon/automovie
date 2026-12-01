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
  | IAutoMovieMotionFrameTarget.ITurn
  | IAutoMovieMotionFrameTarget.IBetween
  | IAutoMovieMotionFrameTarget.IAimed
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
    | IMirror<IEntity>
    | ITurn<IEntity>;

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

  /**
   * Another target's frame turned about a line through two targets, all three
   * read at the same second: the clasped forearms of an arm-wrestle swaying
   * about the line through the two planted elbows. Its origin and axes are
   * `of`'s, rotated right-handed by `degrees` about the axis through `from`'s
   * origin toward `to`'s. `from` and `to` at one point leave no axis and are
   * refused.
   */
  export interface ITurn<Of = IAutoMovieMotionFrameTarget> {
    /** The variant. */
    type: "turn";

    /** The target whose frame is turned. */
    of: Of;

    /** The target whose origin the axis starts at. */
    from: Of;

    /** The target whose origin the axis points toward. */
    to: Of;

    /** The turn, degrees, right-handed about the axis. */
    degrees: number;
  }
  /**
   * A frame between two targets, read at the same second: its origin
   * `share` of the way from `a`'s origin to `b`'s, its axes `a`'s, `b`'s,
   * the world's, or the acting performer's heading on the floor (`root`), as
   * `axes` says. The shoulders' midpoint a collar is laid at.
   *
   * @todo Not implemented: reading it throws until its body lands.
   */
  export interface IBetween {
    /** The variant. */
    type: "between";

    /** The first target. */
    a: IAutoMovieMotionFrameTarget;

    /** The second target. */
    b: IAutoMovieMotionFrameTarget;

    /** How far from `a` toward `b`, 0 to 1; 0.5 when absent. */
    share?: number;

    /** Whose axes the frame takes; `a`'s when absent. */
    axes?: "a" | "b" | "world" | "root";
  }

  /**
   * A frame at one target's origin with its +Y aimed at another's origin and
   * its roll fixed by a third's +Z, read at the same second: a ring's seat
   * aimed along the finger it slides onto.
   *
   * @todo Not implemented: reading it throws until its body lands.
   */
  export interface IAimed {
    /** The variant. */
    type: "aimed";

    /** The target whose origin is the frame's. */
    at: IAutoMovieMotionFrameTarget;

    /** The target whose origin +Y points toward. */
    toward: IAutoMovieMotionFrameTarget;

    /** The target whose +Z, made square to +Y, is the frame's +Z. */
    roll: IAutoMovieMotionFrameTarget;
  }

  /** A default place in the acting performer's proportions. */
  export interface IPlace {
    /** The variant. */
    type: "place";

    /**
     * The place: a default place before the body (`ahead`, `desk`,
     * `floor`), placed in the performer's floor frame as it entered the
     * action, or a place on the performer's own body, read on its posture so
     * far at the second, so it rides the body (a clasp held through a walk).
     *
     * - `carry`: the grip socket of a hand whose upper arm hangs at the side,
     *   abducted just enough that the forearm clears the trunk by the skin the
     *   tangle audit allows, with the elbow flexed by the defaults key
     *   `carry.elbow`, the forearm ahead. A held prop is carried there by naming
     *   its handle site as the effector.
     * - `hang`: the grip socket of an arm hanging straight from its shoulder
     *   (a loaded arm), abducted just enough that the closed hand (half the
     *   hand's breadth deep) clears the thigh's outer surface, or, for a leg, the sole socket of a foot hanging below
     *   its hip with the knee flexed by the defaults key `hang.knee` (a lost
     *   stirrup).
     * - `clasp`: hands folded flat before the body, the right over the left,
     *   forearms level ahead of upper arms hanging at the sides, halfway down
     *   from the sternum to the waist. For the right hand, the left hand's
     *   dorsum, +Y up and +Z ahead, which its palm is laid on; for the left
     *   hand, its own palm's place one wrist thickness lower, +Y down.
     * - `behindHead`: where that side's palm lies on the back of the head,
     *   beside the midline: a ray onto the head's colliders toward the
     *   head's centre from behind it, turned toward the side just far enough
     *   that a flat hand laid there, fingers toward the midline and up, reaches
     *   the midline and no farther, so two hands' fingertips meet there; +Y the
     *   head's outward normal there, +Z the direction those fingers lie, square
     *   to it.
     * - `chinOnFists`: fists stacked one hand breadth apart under the chin,
     *   the right over the left. For the right hand, the `chin` region, +Y its
     *   outward normal, which the upper fist meets; for the left hand, the
     *   point one hand breadth below it, +Y down, which the lower fist's top
     *   meets under the right fist. +Z ahead.
     * - `aboveKnee`: where that side's palm braces on its own thigh, half the
     *   body's hand length above the knee on the thigh's front: the skin of
     *   the thigh's colliders there, +Y their outward normal (or world up,
     *   with `normal` `up`), +Z the thigh's direction toward the knee made
     *   square to +Y, which the fingers lie along (Kingma, Faber and van
     *   Dieën 2016, J Biomech 49:881: a hand on the thigh "just above the
     *   knee" supports the trunk in a low posture). It is the skin frame
     *   only; the palm's own standoff is the reaching command's.
     * - `presented`: the back of that side's forearm held across the front
     *   of the waist, palm down, at its middle, +Y outward: where a self
     *   touch of one's own forearm lands.
     * - `lap`: the top of the seated `entity`'s thighs between their middles,
     *   +Z from the hips toward the knees, +Y up.
     *
     * @todo `presented` and `lap` are not implemented: reading either throws
     *   until its body lands.
     */
    name:
      | IAutoMovieMotionHumanTarget.Name
      | "carry"
      | "hang"
      | "clasp"
      | "behindHead"
      | "chinOnFists"
      | "aboveKnee"
      | "presented"
      | "lap";

    /**
     * The side a place by one limb is taken on; the place's own, or the
     * midline, when absent. `carry`, `hang`, `clasp`, `behindHead`,
     * `chinOnFists` and `aboveKnee` need one.
     */
    side?: AutoMovieHumanSide;

    /**
     * The performer whose body the place is on, for `lap`; the acting
     * performer when absent.
     */
    entity?: string;

    /**
     * The limb a sided place is taken for: `arm` places a hand, `leg` a foot,
     * which only `hang` takes. `arm` when absent.
     */
    limb?: "arm" | "leg";

    /**
     * The direction a body place's +Y takes: `surface`, the skin's outward
     * normal, or `up`, world up at the same origin (a palm pressing straight
     * down on a bent-over thigh). Only `aboveKnee` reads it; `surface` when
     * absent.
     */
    normal?: "surface" | "up";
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
