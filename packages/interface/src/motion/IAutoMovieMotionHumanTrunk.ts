import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanAuthoring } from "./IAutoMovieMotionHumanAuthoring";
import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionPhases } from "./IAutoMovieMotionPhases";

/**
 * Trunk commands and their results: a lean, a turn about the vertical, a
 * crouch into the knees, a bow from the hips and a counterbalance under a limb
 * held out (`AutoMovieMotionHumanTrunk`).
 *
 * Every command's props carry the act's phases and an influence over two of
 * their instants (`IAutoMovieMotionPhases.IInfluence`). The command's
 * angle or depth at a second is its stated value times the influence's weight
 * there, so it leaves the posture it was given at the window's opening, holds
 * its value times the peak between the ramps, and returns by the window's
 * close, minimum-jerk on each ramp (Flash and Hogan 1985).
 *
 * Angles are degrees. Distances are metres. Directions in the performer's
 * floor frame are azimuths about +Y from the facing at the window's opening,
 * positive toward the performer's left.
 */
export namespace IAutoMovieMotionHumanTrunk {
  /**
   * Where a lean points: a fixed direction in the performer's floor frame, or
   * toward or away from a frame target.
   */
  export type Toward =
    | IAutoMovieMotionHumanTrunk.IHeading
    | IAutoMovieMotionHumanTrunk.ITarget;

  /** A direction fixed in the performer's floor frame. */
  export interface IHeading {
    /** The variant. */
    type: "heading";

    /**
     * Degrees about +Y from the facing at the window's opening, positive
     * toward the performer's left: 0 forward, 90 to the left, 180 back.
     */
    azimuth: number;
  }

  /**
   * The horizontal direction from the hips to a frame target's origin, or the
   * opposite direction when `away` is set.
   */
  export interface ITarget {
    /** The variant. */
    type: "target";

    /** The frame target, read by `AutoMovieMotionHumanFrame.at`. */
    target: IAutoMovieMotionFrameTarget;

    /** Lean away from the target instead of toward it; `false` when absent. */
    away?: boolean;

    /**
     * `frozen` reads the target once, at the window's opening second; `live`
     * reads it at every second, so the lean follows a moving target. `frozen`
     * when absent.
     */
    track?: "frozen" | "live";
  }

  /**
   * How a lean is shared between the pelvis and the spine.
   *
   * - `spine`: the lumbar, thoracic and cervical joints alone, in the
   *   defaults' shares (`trunk.share.lumbar`, `trunk.share.thoracic`,
   *   `trunk.share.cervical`: 0.28, 0.08 and 0 after Esola et al. 1996), each
   *   within its range. Where a joint reaches its range, the rest goes to the
   *   others in their shares.
   * - `rhythm`: the lumbopelvic rhythm. Leaning forward, the pelvis takes 0.64
   *   of the angle (Esola et al. 1996, Spine 21:71), no more than the hip
   *   flexion the planted legs leave, and the spine takes the rest as `spine`
   *   shares it. Any other direction is a pelvic tilt alone.
   * - `hips`: the whole body above the hip joints tilts rigidly about them,
   *   and the spine keeps its angles.
   * - `ankles`: the whole body tilts rigidly about the midpoint of the
   *   planted ankles where the posture at the window's opening plants them,
   *   the legs keeping their goals (the ankle strategy, an inverted pendulum
   *   about the ankles): the tip of a body drawn off its base (kuzushi), its
   *   centre of mass carried past the toes. The ankles' dorsiflexion (forward)
   *   or plantar flexion (backward) room bounds its part along the facing.
   */
  export type Share = "spine" | "rhythm" | "hips" | "ankles";

  /**
   * A lean of the trunk over a window: along a direction by an angle, or by
   * the least lean that keeps goals within reach, or both.
   *
   * With `toward` and `angle`, the lean is that angle along that direction.
   * With `within`, it is the least forward hinge about the hip joints that
   * keeps every hand goal inside its margin of the arm's reach and brings
   * every head-point goal onto its goal (a peek past a wall's end) while the
   * goal is held, added to the stated lean when one is given. The
   * planted legs keep their goals: the root is lowered until both reach their
   * feet, so the feet stay on their plants.
   *
   * @template Instant The instants the phases name.
   */
  export interface ILean<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** Where the stated lean points; with `angle`, or neither when `within` is given. */
    toward?: IAutoMovieMotionHumanTrunk.Toward;

    /**
     * The stated lean at the influence's full weight, degrees; positive; with
     * `toward`. Absent with `toward` and `shift`, the hips travel along
     * `toward` with the trunk upright, a weight shift over planted feet.
     */
    angle?: number | IForceAngle;

    /**
     * Goals the lean keeps within reach: a hand within its margin of the arm's
     * reach (`IAutoMovieMotionGoal.margin`; the defaults key `reach.margin`, a
     * least elbow flexion, when absent), or a head point
     * (`IAutoMovieMotionHumanEffector.IHead`) on its goal within the defaults'
     * `contact.point`, carried by the hinge alone. A goal no hinge reaches is
     * refused with the farthest offset `s*` along its `approach` that is
     * reachable, so a goal placed an exposure past an edge is feasible at that
     * exposure plus `s*`. None when absent.
     */
    within?: readonly IAutoMovieMotionHumanEffectorGoal[];

    /** How the lean is shared between the pelvis and the spine; `rhythm` when absent. */
    share?: IAutoMovieMotionHumanTrunk.Share;

    /**
     * How far the hips travel over the floor along the lean's direction at the
     * influence's full weight, metres; negative travels against it. None when
     * absent.
     */
    shift?: number;

    /**
     * The instant the movement this lean prepares opens (a reach, a throw, a
     * step). The lean then starts the performer's anticipatory postural lead
     * before it (`AutoMovieMotionHumanVariation.anticipation`, longer for an
     * elite), never before the act's start nor after `from`, and still reaches
     * full weight where it would. The window as given when absent.
     */
    prepares?: Instant;
  }

  /**
   * A lean set against a steady force: the angle whose tangent is the force's
   * share on this body over the body's weight, `atan(newtons * share / (m *
   * g))`, as a holder leans against a hose's reaction.
   */
  export interface IForceAngle {
    /** The variant's tag. */
    type: "force";
    /** The force, newtons, positive. */
    newtons: number;
    /** The share of it this body bears, 0 to 1. */
    share: number;
  }

  /**
   * The goals an act's parts keep within reach, which
   * `AutoMovieMotionHumanAuthoring.act` gathers from every part's `leans`
   * (`AutoMovieMotionHumanTrunk.within`).
   */
  export interface IWithin {
    /** The goals, each over its window, in part order. */
    leans: readonly IAutoMovieMotionHumanAuthoring.ILean[];
  }

  /**
   * How far a turn goes: a yaw in degrees, or the yaw that faces a frame
   * target.
   */
  export type Turn = IAutoMovieMotionHumanTrunk.IYaw | IAutoMovieMotionHumanTrunk.ITarget;

  /** A turn by a stated yaw. */
  export interface IYaw {
    /** The variant. */
    type: "yaw";

    /** The yaw at the influence's full weight, degrees, positive toward the performer's left. */
    degrees: number;
  }

  /**
   * A turn of the trunk about the vertical, over a window.
   *
   * The yaw is a twist shared by the lumbar and thoracic joints in the
   * defaults' `trunk.twist.lumbar` and `trunk.twist.thoracic` shares (0.4 and
   * 0.6, provisional), each within its range. Where a joint reaches its range,
   * the rest goes to the other. A
   * target's yaw is the azimuth of its origin from the hips' facing, and its
   * `away` is ignored.
   *
   * @template Instant The instants the phases name.
   */
  export interface ITurn<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** How far the trunk turns. */
    by: IAutoMovieMotionHumanTrunk.Turn;

    /**
     * Whether the neck and head take back the turn within their ranges, half
     * each, so the head keeps facing where it did (the head-righting reflex);
     * `false` when absent, when the head turns with the chest.
     */
    righting?: boolean;
  }

  /**
   * A crouch, over a window: the hips sink into the knees and move back, and the
   * trunk inclines forward over them by the lumbopelvic rhythm.
   *
   * The legs are planted where the posture at the window's opening puts the
   * feet, so the knees bend under the sinking hips whatever the action before
   * left: a stance with leg goals, or legs held by joint angles alone.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICrouch<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * How deep the crouch goes at the influence's full weight: the hips' drop
     * in metres, not negative, or a knee flexion (`IKnee`), which fits every
     * body alike.
     */
    depth: IAutoMovieMotionHumanTrunk.Depth;

    /**
     * The trunk's forward inclination at the influence's full weight, degrees,
     * shared by the lumbopelvic rhythm (`Share` `rhythm`); not negative. With a
     * knee depth, it inclines no farther than the lumbar and thoracic joints
     * reach once the folded thighs leave the pelvis no room.
     */
    pitch: number;

    /**
     * How far the hips move back along the facing at the influence's full
     * weight, metres; negative moves them forward. None when absent.
     */
    back?: number;

    /**
     * The legs the crouch plants; both when absent. A leg left out stays the
     * other parts' to place. A knee depth plants both.
     */
    legs?: readonly AutoMovieHumanSide[];

    /**
     * The instant the movement this crouch prepares opens (a jump's push, a
     * lift). The crouch then starts the performer's anticipatory postural lead
     * before it (`AutoMovieMotionHumanVariation.anticipation`), never before
     * the act's start nor after `from`, and still reaches full weight where it
     * would. The window as given when absent.
     */
    prepares?: Instant;
  }

  /**
   * A head point brought to a goal by the spine and neck over a window
   * (`AutoMovieMotionHumanTrunk.head`): a kiss, a chin on a partner's
   * shoulder, the back of the head or a temple against a partner.
   *
   * The goal's effector is a head point (`IAutoMovieMotionHumanEffector.IHead`,
   * the body's own surface region of that name); a target on another entity
   * is read `live` and any other `frozen` unless the goal's `track` says
   * otherwise. The window follows the reach's stages: the head leaves the
   * posture before it at `from`, holds the goal from `at` to `until`, and is
   * back at `to`.
   *
   * @template Instant The instants the phases name.
   */
  export interface IHead<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The head point and the frame it is held to. */
    goal: IAutoMovieMotionHumanEffectorGoal;

    /** The instant the head starts toward the goal. */
    from: Instant;

    /** The instant the head point reaches the goal. */
    at: Instant;

    /** The last instant the goal is held; `at` when absent. */
    until?: Instant;

    /** The instant the head is back where the posture before it holds it. */
    to: Instant;

    /**
     * Lean from the hips first: the body above the hip joints hinges forward
     * by the hinge that carries the head point nearest the goal (within the
     * hip flexion the planted legs leave), and the spine and the neck close
     * the rest. A kiss, a bow of the head to a partner's hand. `false` when
     * absent: the hips stay and the spine and the neck carry the head alone.
     */
    lean?: boolean;

    /**
     * The head's turn about the neck while it holds the goal, degrees,
     * positive toward the performer's left, shared half by the neck and half
     * by the head: a cheek or a lip kiss turns about 30 degrees so the noses
     * clear. The turn is part of the solve, so the head point still lands on
     * the goal. None when absent.
     */
    turn?: number;

    /**
     * What the body does, in order, when the hinge, the spine, the neck and
     * `turn` leave the head point short: `rise` lifts both heels about the
     * balls by the least angle that closes the miss, `lower` sinks the knees
     * over the planted feet by the least depth that does. None when absent:
     * the miss is refused.
     */
    recourse?: readonly ("rise" | "lower")[];
  }

  /** A crouch's depth: the hips' drop in metres, or a knee flexion. */
  export type Depth = number | IAutoMovieMotionHumanTrunk.IKnee;

  /**
   * A crouch's depth as the knee's flexion at its lowest pose.
   *
   * The shank tilts forward by the crouching ankle's dorsiflexion (the
   * defaults' `crouch.ankle`, 28 degrees, the most measured while crouching;
   * Hyodo et al. 2017, Braz J Phys Ther 21:159), no more than the ankle's
   * range, plus the heel lift when the heels
   * are up, and the thigh takes the rest of the knee flexion, so the hip
   * joints' place over the ankles follows from the leg's two lengths. On the
   * way down the shank and the thigh tilt together by the descent's share, so
   * the heel stays down until the ankle reaches its range and then rises about
   * the toes' joint by the rest: the heel-off of a range-limited ankle.
   */
  export interface IKnee {
    /** The variant. */
    type: "knee";

    /** The knee's flexion at the lowest pose, degrees; positive. */
    degrees: number;

    /**
     * `flat` keeps the heels down; `up` lifts them about the toes' joint by
     * the defaults' `crouch.heel` at the lowest pose (30 degrees,
     * provisional). `flat` when absent.
     */
    heels?: "flat" | "up";
  }

  /**
   * A bow from the hips, over a window: the body above the hip joints pitches
   * forward about them, the legs keep their goals, and the head stays on the
   * trunk's line. A look during the bow is `AutoMovieMotionHumanLook.at`'s.
   *
   * @template Instant The instants the phases name.
   */
  export interface IBow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The forward pitch at the influence's full weight, degrees; positive. */
    angle: number;

    /**
     * How far the hips move back along the facing at the influence's full
     * weight, metres, the counter-movement of a standing bow; none when absent.
     */
    back?: number;

    /**
     * The opening instant of the movement this bow prepares. The bow starts
     * as early as the performer's anticipatory lead before that instant,
     * within the act, and still peaks at the original time. Omit to use the
     * window as given.
     */
    prepares?: Instant;
  }

  /**
   * A counterbalance, over a window: the hips move back along the facing under
   * a limb held out ahead (a kick's leg, a load at arm's length) and come
   * forward again as it returns, by the least shift that puts the centre of
   * mass of the posture at `at` back over the feet.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICounterbalance<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IAutoMovieMotionPhases.IInfluence<Instant> {
    /** The act's phases, whose instants the window names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant of the limb's fullest extension, whose posture is balanced. */
    at: Instant;

    /**
     * The instant the limb's movement opens (a kick's chamber). The hips then
     * start moving back by the performer's anticipatory postural lead before
     * it (`AutoMovieMotionHumanVariation.anticipation`), never before the act's
     * start nor after `from`, and still reach full weight where they would.
     * The window as given when absent.
     */
    prepares?: Instant;
  }

  /**
   * A trunk inclined forward by an angle shared by the lumbopelvic rhythm: the
   * pelvis pitch it takes and the spine and chest flexion added to the given
   * joints. A backward inclination is the pelvis alone, since leaning back is a
   * pelvic tilt. It holds the pelvis pitch, degrees, and the joints with the
   * flexion added.
   */
  export type IInclineResult = {
    /**
     * Root pitch in degrees remaining after distributing the inclination among
     * trunk joints.
     */
    pitch: number;
    /** Clinical-degree joint rotations distributing the trunk inclination. */
    joints: IAutoMovieMotionHumanPosture["joints"];
  };

  /**
   * A trunk or head region's world point and outward unit normal on a posture.
   */
  export type IRegionResult = {
    /** Selected trunk surface point in world metres. */
    point: IAutoMovieVector3;
    /** Outward trunk surface unit normal in world coordinates. */
    normal: IAutoMovieVector3;
  };

  /**
   * Where a ray meets the trunk or head colliders of a posture. Only the
   * pelvis, spine, chest, neck and head are
   * tested, so an already placed limb does not hide the trunk surface used by a
   * hand rest.
   */
  export type ISurfaceResult = {
    /** Selected trunk surface point in world metres. */
    point: IAutoMovieVector3;
    /** Outward trunk surface unit normal in world coordinates. */
    normal: IAutoMovieVector3;
  };
}
