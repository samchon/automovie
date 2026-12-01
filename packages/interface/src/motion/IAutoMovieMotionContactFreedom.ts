import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * The turns, and for some contacts the slides, a held hand or foot may take
 * without breaking its hold, named by the shape of what it holds: a fist
 * rolling round a rail, a palm spinning on a ball, fingers hooked over a
 * strap, a hand going round a steering wheel.
 *
 * Declare one on a goal (`IAutoMovieHumanLimbGoal.freedom`) whenever the
 * contact's geometry leaves a turn free. The arm planner and the limb fit then
 * choose the free turn the arm or leg takes most comfortably, instead of
 * forcing the one the goal's rotation happens to name. Pick the variant by
 * the contact's shape:
 *
 * - a tool clamped in the hand, or a contact that must not turn: `fixed`;
 * - a palm on a ball: `sphere`;
 * - a power grip round a bar, rail or handle: `cylinder`;
 * - fingers hooked over a bar or strap, with no thumb round it: `hook`;
 * - a flat face on a plane (a palm on a table, a sole on a pedal): `slab`;
 * - a grip on a wheel's rim that may go round the wheel: `ring`;
 * - a held tool's line that may slope within a range (a saw on its cut):
 *   `cone`;
 * - a grip that may slide along a moving run (a rein, a rope, a handrail):
 *   `path`.
 *
 * For discrete alternatives a continuous freedom cannot express (a pinch or a
 * palm, an overhand or an underhand grip), use the goal's family
 * (`IAutoMovieHumanLimbGoal.family`) instead.
 *
 * Every direction is a unit vector in the hand's or foot's rest frame from its
 * joint (the wrist or the ankle), the frame `IAutoMovieHumanLimbGoal.contact`
 * is in. Every angle is in degrees and is measured from the site's own turn,
 * the goal's rotation. Put the goal's contact on the free axis, so the limb
 * turns about the line through its contact.
 *
 * The readers remove the free turn from the limb's turn off the goal's
 * rotation, then hold every other turn to the planner's tolerance, the angle a
 * joint is resolved to. The free turn is found by swing–twist decomposition
 * (Dobrowolski 2015, "Swing-twist decomposition in Clifford algebra",
 * arXiv:1506.05481). A bounded turn or slide is held at its bound, as a joint
 * range is. A freedom frees only what its variant names, and never loosens the
 * clearance or a joint's range. Nothing here is refused; a goal the limb
 * cannot meet within its freedom is refused by the planner as any held frame
 * is.
 *
 * A freedom is a plain declaration: skill and seed do not change it, and the
 * planner chooses within it deterministically from the trajectory.
 *
 * Absent on a goal, the goal's rotation is a strong preference rather than a
 * hold: the planner weighs the hand's turn off it against the arm's comfort.
 * Declaring any freedom, `fixed` included, makes the hold exact in every turn
 * the freedom does not free.
 */
export type IAutoMovieMotionContactFreedom =
  | IAutoMovieMotionContactFreedom.IFixed
  | IAutoMovieMotionContactFreedom.ISphere
  | IAutoMovieMotionContactFreedom.ICylinder
  | IAutoMovieMotionContactFreedom.IHook
  | IAutoMovieMotionContactFreedom.ISlab
  | IAutoMovieMotionContactFreedom.IRing
  | IAutoMovieMotionContactFreedom.ICone
  | IAutoMovieMotionContactFreedom.IPath;

/** Companion types of {@link IAutoMovieMotionContactFreedom}. */
export namespace IAutoMovieMotionContactFreedom {
  /**
   * Holds the whole frame: the limb takes exactly the goal's rotation, as a
   * tool clamped in the hand or a glued contact does.
   *
   * Declare it where the hand must keep the goal's rotation exactly. Without
   * any freedom the rotation is only weighed against the arm's comfort, and
   * the planner may leave a small turn where the wrist's range clamps it.
   */
  export interface IFixed {
    /** The variant's tag. */
    type: "fixed";
  }

  /**
   * A palm on a ball: the hand spins freely about the palm's normal, which
   * stays aimed through the ball's centre, since a ball looks the same from
   * every turn. With {@link round}, the contact may also roll round the ball
   * within the band the palm covers, the normal following it through the
   * centre.
   *
   * Use it for a ball pushed, pressed, held or dribbled. For a flat face,
   * use {@link ISlab}; for a bar, {@link ICylinder}.
   */
  export interface ISphere {
    /** The variant's tag. */
    type: "sphere";

    /** The palm's outward normal at the contact, pointing into the ball. */
    normal: IAutoMovieVector3;

    /**
     * The ball the contact may roll round. Absent, the contact stays on the
     * site and only the spin about the normal is free.
     */
    round?: IRound;
  }

  /**
   * How far round a ball a palm's contact may roll from its site
   * ({@link ISphere.round}).
   */
  export interface IRound {
    /**
     * The distance from the ball's centre to the site's contact, metres,
     * positive: the ball's radius plus the palm's stand-off on it. The centre
     * lies this far along the site's palm normal from the site.
     */
    radius: number;

    /**
     * The largest turn of the contact about the ball's centre, degrees, in
     * any direction from the site, from 0 to 90. Take it as the arc the
     * palm's half breadth `e` spans on the ball, `asin(min(1, e / radius))`,
     * so the palm keeps covering the site.
     */
    band: number;
  }

  /**
   * A power grip round a bar: the hand rolls freely about the bar's axis,
   * since a round section wrapped by the fingers is gripped alike at any roll
   * (a rail, a handlebar, a pole, a pinch's opposition line). With
   * {@link slide}, the contact may also move along the bar between its usable
   * ends.
   *
   * Use it for a round handle held in the full fist. For fingers hooked over
   * a bar with no thumb round it, use {@link IHook}; for a wheel's rim that
   * the hand may go round, {@link IRing}.
   */
  export interface ICylinder {
    /** The variant's tag. */
    type: "cylinder";

    /**
     * The bar's axis exactly as the closed grip holds it, not snapped to the
     * grip socket's forward. The contact lies on it.
     */
    axis: IAutoMovieVector3;

    /**
     * How far the contact may slide along the axis from its site. Absent,
     * the hand keeps its place on the bar.
     */
    slide?: ISlide;
  }

  /**
   * How far a contact may slide along a bar from its site
   * ({@link ICylinder.slide}), metres. Take it from the bar's usable length
   * less the hand's breadth, split about the site.
   */
  export interface ISlide {
    /** The slide against the axis's direction, metres, at least 0. */
    back: number;

    /** The slide along the axis's direction, metres, at least 0. */
    ahead: number;
  }

  /**
   * Fingers hooked over a bar or strap with no thumb round it (an oar's
   * handle, a bag's strap, a pull-up bar in a hook grip): the hand rolls
   * freely about the bar's axis, as {@link ICylinder} does. The bar may also
   * lie diagonally across the flexed fingers, up to {@link diagonal}, which
   * is a turn about the palm's normal.
   *
   * Use it only where no thumb wraps the bar; a full fist is
   * {@link ICylinder}, which frees no diagonal.
   */
  export interface IHook {
    /** The variant's tag. */
    type: "hook";

    /** The bar's axis. The contact lies on it. */
    axis: IAutoMovieVector3;

    /**
     * The palm's outward normal, across {@link axis}: the axis the diagonal
     * turns about.
     */
    across: IAutoMovieVector3;

    /**
     * The largest diagonal of the bar across the fingers, degrees either way
     * from the site's, at least 0 and below 90: the angle at which the bar
     * still lies across the middle phalanges of the index and little
     * fingers. Cite the source of the value where it is declared.
     */
    diagonal: number;
  }

  /**
   * A flat face on a plane (a palm pressed on a table or a wall, a phone's
   * screen on the ear, a sole on a pedal): free to spin about the plane's
   * normal, the whole way round, or within {@link turn} when given. The
   * contact stays on the site.
   *
   * Use it wherever the face's spin on the plane reads as natural. For a
   * curved surface, use {@link ISphere}.
   */
  export interface ISlab {
    /** The variant's tag. */
    type: "slab";

    /** The face's outward normal at the contact, pointing into the plane. */
    normal: IAutoMovieVector3;

    /**
     * A frame whose axis `normal` names instead, read at the contact: a held
     * prop's face as it sits in the hand. `normal` is in the hand's or foot's
     * rest frame when absent.
     *
     * @todo Not implemented: a contact that gives it is read as if absent.
     */
    of?: IAutoMovieMotionFrameTarget;

    /**
     * The spin about the normal the face may take from the site's, degrees,
     * `from` to `to`, read right-handed about {@link normal}: a phone's
     * screen turns only as far as the ear allows. Free the whole way round
     * when absent.
     */
    turn?: ITurn;

    /**
     * The spin, degrees, within {@link turn}, that the fit starts from and
     * prefers among equally good ones: a foot resting heel down on a pedal
     * or a stirrup. It frees nothing more and holds nothing more; it only
     * orders the fit's search. The site's own turn, 0, when absent.
     */
    bias?: number;
  }

  /**
   * A grip on a wheel's rim (a steering wheel, a valve wheel, a ship's
   * wheel): the hand rolls freely about the rim, as round a bar, and may also
   * go round the wheel's centre, turning about the wheel's axis as it goes,
   * within {@link arc} when given. The contact moves on the circle of
   * {@link radius} about the axis through the centre, which lies
   * {@link radius} along {@link inward} from the site's contact.
   *
   * Use it where the hand may change its place on the rim, as hand-over-hand
   * steering does. For a hand that keeps its place on the rim, use
   * {@link ICylinder} about the rim's tangent.
   */
  export interface IRing {
    /** The variant's tag. */
    type: "ring";

    /** The wheel's axis of revolution. */
    axis: IAutoMovieVector3;

    /** The direction from the contact to the wheel's centre, across `axis`. */
    inward: IAutoMovieVector3;

    /**
     * The distance from the contact to the wheel's centre, metres, positive:
     * the rim's radius at the contact.
     */
    radius: number;

    /**
     * How far round the centre the contact may go from the site's, degrees,
     * read right-handed about {@link axis}. Free the whole way round when
     * absent.
     */
    arc?: ITurn;
  }

  /**
   * A held tool's line that may slope within a cone about the site's line
   * and turn freely about itself (a saw's blade sloped down to its cut, a
   * brush tilted on a wall): the line's angle from {@link axis} stays between
   * {@link from} and {@link to}, in any direction round it. The contact stays
   * on the site.
   *
   * Use it where the tool's slope is free within a range but its line
   * matters. For a line held exactly, use {@link ICylinder} about it.
   */
  export interface ICone {
    /** The variant's tag. */
    type: "cone";

    /** The site's line, the cone's axis. The contact lies on it. */
    axis: IAutoMovieVector3;

    /** The least angle of the line from `axis`, degrees, at least 0. */
    from: number;

    /**
     * The greatest angle of the line from `axis`, degrees, at least `from`
     * and at most 180.
     */
    to: number;
  }

  /**
   * A grip round a run that may move while it is held (a rein, a rope, a
   * handrail): the hand rolls freely about the run and slides along it
   * within the run's usable length, as {@link ICylinder} with a
   * {@link ICylinder.slide} does, but on a frame read again at every second.
   *
   * At each second the grip resolves it in closed form to that cylinder: the
   * axis is the run's direction at the point nearest the hand, in the hand's
   * frame, and the slide reaches the run's ends from that point. The planner
   * therefore never reads a path itself.
   *
   * Use it where the held run moves with its owner (a horse's head, a
   * swaying rope). For a fixed bar, declare {@link ICylinder} directly.
   */
  export interface IPath {
    /** The variant's tag. */
    type: "path";

    /**
     * The run's frame, read at every second: its origin is the middle of the
     * run and its +X the run's direction there, as for an affordance
     * (`AutoMovieAffordanceKind`).
     */
    along: IAutoMovieMotionFrameTarget;

    /**
     * The run's usable length, metres, positive, centred on the frame's
     * origin: the hand may slide half of it either way.
     */
    length: number;
  }

  /**
   * The bounds of a free turn about an axis from the site's, degrees
   * ({@link ISlab.turn}, {@link IRing.arc}). They need not be symmetric about
   * 0, and are mirrored with the limb.
   */
  export interface ITurn {
    /** The least turn, degrees, from -180. */
    from: number;

    /** The greatest turn, degrees, at least `from` and at most 180. */
    to: number;
  }
}
