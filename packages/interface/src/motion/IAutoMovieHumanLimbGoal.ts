import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieSwivelSeed } from "../pose/IAutoMovieSwivelSeed";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieHumanLimbGoalAxisRange } from "./IAutoMovieHumanLimbGoalAxisRange";
import type { IAutoMovieHumanLimbGoalAxisValues } from "./IAutoMovieHumanLimbGoalAxisValues";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieHumanEffectorPointLimit } from "./IAutoMovieHumanEffectorPointLimit";
import type { IAutoMovieHumanLimbReference } from "./IAutoMovieHumanLimbReference";
import type { IAutoMovieMotionHumanColliders } from "./IAutoMovieMotionHumanColliders";
import type { IAutoMovieMotionHumanPrimitive } from "./IAutoMovieMotionHumanPrimitive";

/**
 * An arm or leg effector goal with its bend direction, optional contact
 * constraints and reference configuration. Coordinates are world metres unless
 * on names the posed bone frame; resolveHumanPosture admits attachment order
 * and fits the goal.
 */
export interface IAutoMovieHumanLimbGoal {
  /** Where the end joint (wrist or ankle) goes, world metres. */
  point: IAutoMovieVector3;

  /** A world point the middle joint (elbow or knee) bends toward. */
  bend: IAutoMovieVector3;

  /**
   * The law has placed the middle joint at `bend`. The fit keeps that
   * position where the joint's range and the rest of the limb admit it.
   */
  bendPlaced?: true;

  /**
   * What the goal promises about `point` when the limb cannot reach it from
   * where its root joint (shoulder or hip) stands.
   *
   * - `"exact"`: the end joint is on `point`; a point farther from the root joint
   *   than the limb's two segments reach, by more than 1 mm, is refused by the
   *   fit as `reach` on `<limb>.point` (`rightArm.point`) with the shortfall in
   *   millimetres, located to the action that asked it. A contact the law lays
   *   the hand or foot on (a grip, a touch, a rest) is exact.
   * - `"toward"`: the limb extends toward `point` and stops where its segments
   *   end, short of it, with no refusal. For a direction rather than a place (a
   *   point to reach out toward), a search that fits a candidate and reads how
   *   far it falls short, a declared miss (a strike's miss-at-maximum-reach),
   *   and a planted foot under a nearly straight knee.
   *
   * `"toward"` when absent.
   *
   * @example
   *   const grip: IAutoMovieHumanLimbGoal = {
   *     point: handle,
   *     bend: elbowHint,
   *     reach: "exact",
   *   };
   */
  reach?: "exact" | "toward";

  /**
   * Where an arm's elbow goes when the law leaves it to the body: `"strain"`
   * takes, among the places that leave the hand's rotation error least, the one
   * where the arm strains least, read from the fit's own sweep
   * (`AutoMovieMotionHumanBend.strainOf`), with `bend` serving only where no
   * place is legal. `"placed"` says `bend` is itself the elbow's place, which
   * the law's own elbow search chose (`AutoMovieMotionHumanBend.solve`): the
   * fit takes the swivel that puts the elbow there, refined locally, and sweeps
   * only where that is not legal, so the place is searched once. Absent, `bend`
   * decides; a leg ignores it.
   */
  elbow?: IAutoMovieHumanLimbGoal.Elbow;

  /** The hand's or foot's world rotation from its rest, when the law sets it. */
  rotation?: IAutoMovieQuaternion;

  /** Whether the limb bears on a fixed contact the transition must not move. */
  planted?: boolean;

  /**
   * The contact the hand or foot turns about, in its rest frame relative to its
   * joint (a heel, a ball, a palm): when `rotation` cannot be met exactly
   * within the limb's range, the end joint is re-aimed so this point stays
   * where the goal puts it, and the rotation gives way, as a foot pivots on its
   * ball.
   */
  contact?: IAutoMovieVector3;

  /**
   * Points in the end joint's own frame whose world positions must remain
   * within their bounds of the asked frame. Requires rotation. These hard task
   * limits accompany the contact when a path is planned; a held tool names both
   * ends of its working line.
   */
  limits?: readonly IAutoMovieHumanEffectorPointLimit[];

  /**
   * The bone the goal is attached to, when it moves with the body rather than
   * staying in the world: `point` and `bend` are then in the bone's posed frame
   * (relative to its posed world position and rotation) and `rotation` composes
   * after the bone's. The resolver carries them into the world from the pose
   * being fitted, after the trunk, the head, any layer and any transition
   * offset have placed the bone, so a palm on the chin or in a pocket stays
   * there when breathing or a glance moves the body. A limb attached to another
   * limb's bone is fitted after it; a bone of the limb's own chain, or two
   * limbs attached to each other, is refused (`resolveHumanPosture.order`,
   * `resolveHumanPosture.world`).
   */
  on?: AutoMovieHumanoidBone;

  /**
   * The limb's own solution at one instant of the action the law names (the
   * grasp, the clasp, the placement): the clinical angles of its upper and
   * lower bones there, as `resolveHumanPosture.reference` reads them. Where the
   * goal can be met by more than one arm or leg configuration, the fit keeps
   * the one nearest this reference, so the limb stays on one side of the choice
   * for the whole stroke. It is a constant of the plan, never a previous frame,
   * so the pose stays a function of time alone. A degree of joint turn from the
   * reference counts like a degree of hand or foot rotation error, so a law
   * gives it in full from the named instant on (the hold after a grasp) and,
   * over the reach toward that instant, raises its `weight` from 0 to 1 with
   * the reach's own progress: the reference is that instant's solution, so the
   * reach arrives at it exactly, and on the way the growing weight keeps the
   * limb on the reference's side where two configurations nearly tie instead of
   * letting it switch between them.
   */
  reference?: IAutoMovieHumanLimbReference;

  /**
   * The swivel and bend branch the law's own plan places this limb at, at this
   * second: a trajectory of the limb planned once over the action, a fit at each of
   * its knots continuing the one before from the limb as the action was
   * entered, and the trajectory's continuous interpolation between them. Every
   * reader of the goal (the display, the arm planner's base, a law reading its
   * own posture's bones) places the limb there in closed form with no search,
   * so all of them read one limb. The plan guarantees it stands; a read never
   * refines it. None when absent: each reader fits the limb itself.
   */
  seed?: IAutoMovieSwivelSeed;

  /**
   * Another body's colliders, placed in the world, an arm keeps clear of on its
   * way and at its goal (a partner whose head, cheek or back the hand is sent
   * to): its forearm keeps the clearance it keeps from its own trunk, except
   * that the wrist's own depth in them excuses nothing, since no goal put the
   * wrist inside another person. Ignored on a leg.
   */
  clear?: readonly IAutoMovieMotionHumanColliders.IPlaced[];

  /**
   * Colliders of subjects that are no human body (a prop, an animal: the horse
   * a rider's sabre must clear), placed in the world, which the arm keeps clear
   * of as it does `clear`, each named in a refusal by its subject and part.
   * Ignored on a leg.
   */
  clearExternal?: readonly IAutoMovieMotionHumanColliders.IExternal[];

  /**
   * Metres added to the gap the arm keeps from the colliders in {@link clear}
   * and {@link clearExternal} (a partner kept at arm's length, a hot stove), a
   * distance, unlike {@link clearanceOn}, which carries collider frames:
   * every shape among them is read grown by it, so the planner's own gap holds
   * this much farther out. It adds nothing to the gap from the arm's own trunk
   * or to the shapes the hand rests on. None when absent.
   */
  clearance?: number;

  /**
   * Another body's colliders, placed in the world, the goal lays the hand on
   * (the partner's segment a palm rests on): the forearm keeps clear of them as
   * of `clear`, except that near the wrist it asks no more room than the goal
   * gives, since the goal puts the hand on their surface.
   * Ignored on a leg.
   */
  rests?: readonly IAutoMovieMotionHumanColliders.IPlaced[];

  /**
   * The performer's own segments the hand is laid on (a pocket's thigh, a
   * holster's hip): on the hold the hand's and its digits' contact with them is
   * its placement, not a collision; the rest of the arm keeps clear of them.
   * None when absent.
   */
  restsOwn?: IAutoMovieHumanLimbGoal.OwnRests;

  /** Collider frames of a rigidly carried partner in this goal's `on` frame. */
  clearanceOn?: IAutoMovieHumanLimbGoal.IClearance;

  /**
   * The frames the law admits for this goal, of which this goal is the nominal
   * one: the planner, not the law, picks within them, once for the hold the
   * goal belongs to, by its own reading of the trajectory (the same reach,
   * clearance and held-frame judgement it refuses by). Absent, the family is
   * this goal alone, of width zero: the planner reads the goal as it is.
   */
  family?: IAutoMovieHumanLimbGoal.IFamily;

  /**
   * Whether the hand touches its site at this instant (a ball it pushes off,
   * a sphere its palms close on): the arm planner meets the site exactly, to
   * the precision the touch is read to, or refuses the instant, rather than
   * within the site's region. Within the region when absent.
   */
  touch?: true;

  /**
   * The turns, and for some contacts the slides, a held hand or foot may
   * take without breaking its hold: a fist rolling round a rail, a palm
   * spinning on a ball, fingers hooked over a strap, a sole on a pedal.
   *
   * Declare it whenever the contact's own geometry leaves a turn free, so the
   * limb finds the most comfortable one instead of being forced into the one
   * {@link rotation} happens to name. The kinds and their fields are in
   * {@link IAutoMovieMotionContactFreedom}. Each is read in the limb's rest
   * frame, the frame of {@link contact}. Put {@link contact} on the free
   * axis, so the limb turns about the line through its contact. The contact
   * then stays on the site, unless the kind also lets it move (a bar's
   * `slide`, a ball's `round`, a wheel's rim), and {@link limits} along that
   * axis keep their places too. Requires {@link rotation}: without one there
   * is no turn to free, and the field is ignored.
   *
   * Declaring it also makes the hold exact. The arm planner and the limb fit
   * remove the free turn from the limb's turn off {@link rotation}, then hold
   * every other turn to the planner's tolerance, the angle a joint is
   * resolved to, and refuse a waypoint they cannot meet so. Declare `fixed`
   * for a contact that must keep the whole of {@link rotation} exactly (a
   * tool clamped in the hand). When absent, {@link rotation} is a strong
   * preference rather than a hold: the planner weighs the hand's turn off it
   * against the arm's comfort and may leave a small turn where the wrist's
   * range clamps it. A bounded freedom is held at its bound, as a joint
   * range is.
   * A freedom frees only what its kind names. It never loosens the
   * clearance or a joint's range.
   *
   * Use {@link family} instead for discrete alternatives a continuous freedom
   * cannot express: a pinch or a palm, an overhand or an underhand grip.
   *
   * Variation: none of its own. The planner chooses the free turn
   * deterministically from the trajectory, so it changes only with the goals
   * that skill and seed move.
   */
  freedom?: IAutoMovieMotionContactFreedom;
}

/** Companion types of {@link IAutoMovieHumanLimbGoal}. */
export namespace IAutoMovieHumanLimbGoal {
  /** The performer's own bones a hand is laid on. */
  export type OwnRests = readonly AutoMovieHumanoidBone[];

  /** Clear and resting segments expressed in the goal's attachment frame. */
  export interface IClearance {
    /** Segments the arm clears throughout its fit. */
    clear: readonly IAutoMovieMotionHumanColliders.IPlaced[];

    /** Segments the hand is placed on, with the same allowances as `rests`. */
    rests: readonly IAutoMovieMotionHumanColliders.IPlaced[];
  }

  /**
   * How an arm's elbow is decided (`IAutoMovieHumanLimbGoal.elbow`): by its own
   * sweep's least strain, or at the place the law's elbow search chose.
   */
  export type Elbow = "strain" | "placed";

  /**
   * A family of goals the law admits at one instant: values along ordered axes,
   * each from its preferred end toward its other, and the goal each choice of
   * values gives at the same instant. The planner picks one value per axis for
   * the whole hold: every axis at its preferred value where the planner admits
   * the trajectory there; otherwise, axis by axis in order, the earlier axes kept
   * and the later at their preferred values, the first admitted value the
   * planner reads coarse to fine (a discrete axis's values in their order; a
   * range's far end, then the points halving it, quartering it and so on, each
   * level nearest the preferred value first), refined toward the preferred
   * value to the axis's resolution. That is the value nearest the preferred one
   * where admission grows away from it; where an admitted band lies wholly
   * between two points of the level that first admits, a nearer value may go
   * unread. Where no value is admitted, the preferred values are taken and the
   * planner refuses as it would the goal alone.
   */
  export type IFamily = IValueFamily | IReadFamily | IPreparedFamily;

  interface IFamilyAxes {
    /**
     * The family's identity across the instants of a hold and the arms of a
     * planned group: goals whose families share it take one choice of values
     * (two hands on one ball), each arm its own goal from them. When
     * `identity` is given, this key labels the family in refusals.
     */
    key: string;

    /** The authored object shared by the instants or arms of this family. */
    identity?: object;

    /**
     * The axes, in the order they are chosen.
     */
    axes: readonly IAxis[];
  }

  export interface IValueFamily extends IFamilyAxes {
    /**
     * Told the values the planner took, once it has chosen, so that the law's
     * own readings of the same hold (a carried object's path) follow the
     * choice. Called once per plan.
     *
     * @param values A value per axis.
     */
    choose(values: readonly number[]): void;

    /**
     * The goal at this same instant for a value on every axis, in the axes'
     * order, each between its axis's `from` and `to`. It carries no family of
     * its own.
     *
     * @param values A value per axis.
     * @returns The goal.
     */
    at(values: readonly number[]): IAutoMovieHumanLimbGoal;
  }

  /** A direct arm goal read from the inputs already known at this instant. */
  export interface IReadFamily extends IFamilyAxes {
    /** Identifies the arm's goal reader over its hold. */
    readonly owner: object;

    /** Read the goal at this instant at the candidate values. */
    at(values: readonly number[]): IAutoMovieHumanLimbGoal;
  }

  /** A family whose candidate and selected movement use the same writer. */
  export interface IPreparedFamily extends IFamilyAxes {
    /** Identifies this arm's writer over every instant of its hold. */
    readonly owner: object;

    /** Prepare the movement at these values once per trial. */
    prepare(values: readonly number[]): IAutoMovieMotionHumanPrimitive["write"];

    /** Read the prepared movement on this instant's inputs. */
    atPrepared(
      write: IAutoMovieMotionHumanPrimitive["write"],
    ): IAutoMovieHumanLimbGoal;
  }

  /** The selected candidate for an identified arm or authored writer. */
  export interface IGoalChoice {
    readonly owner: object;
    readonly values: readonly number[];
  }

  /** The selected candidate when it also carries a prepared channel writer. */
  export interface IPreparedChoice extends IGoalChoice {
    readonly write: IAutoMovieMotionHumanPrimitive["write"];
  }

  /** The exact choice retained with the arm trajectory that used it. */
  export type Choice = IGoalChoice | IPreparedChoice;

  /** Prepared writers by owner, fixed when the plan is composed. */
  export type Choices = ReadonlyMap<
    object,
    IAutoMovieMotionHumanPrimitive["write"]
  >;

  /**
   * One axis of a goal family: a range of one quantity the law states, or the
   * ordered values of a discrete one (`IAxis.IValues`).
   */
  export type IAxis =
    | IAutoMovieHumanLimbGoalAxisRange
    | IAutoMovieHumanLimbGoalAxisValues;
}
