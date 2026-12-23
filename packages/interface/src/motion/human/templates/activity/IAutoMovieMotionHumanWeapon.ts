import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanDefault } from "../../authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanVariation } from "../../authoring/IAutoMovieMotionHumanVariation";
import type { AutoMovieHumanLimb } from "../../body/AutoMovieHumanLimb";
import type { IAutoMovieMotionHumanReach } from "../../reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPhasesReaction } from "../../timing/IAutoMovieMotionHumanPhasesReaction";
import type { IAutoMovieMotionHumanEffector } from "../interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanWeaponExtend } from "./IAutoMovieMotionHumanWeaponExtend";
import type { IAutoMovieMotionHumanWeaponFeintOutcome } from "./IAutoMovieMotionHumanWeaponFeintOutcome";
import type { IAutoMovieMotionHumanWeaponGraze } from "./IAutoMovieMotionHumanWeaponGraze";
import type { IAutoMovieMotionHumanWeaponLand } from "./IAutoMovieMotionHumanWeaponLand";
import type { IAutoMovieMotionHumanWeaponMiss } from "./IAutoMovieMotionHumanWeaponMiss";
import type { IAutoMovieMotionHumanWeaponStop } from "./IAutoMovieMotionHumanWeaponStop";

/**
 * Strikes, limbs offered to a contact, feints and defences.
 *
 * Use a strike for a blow: a punch, a kick, a knee, an elbow, a head butt, or a
 * held weapon's cut or thrust. For a touch without force, use the reach.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanWeapon {
  /**
   * A limb that stops where it first meets another performer.
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface IOffer<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The limb. */
    limb: AutoMovieHumanLimb;

    /** The instant the limb starts to stop on contact. */
    start: Instant;

    /** The instant the limb passes through space freely again. */
    end: Instant;
  }

  /** A strike's delivery shown in part and withdrawn. */
  export interface IFeint {
    /** The full delivery's time, from a novice to an elite. */
    delivery: IAutoMovieMotionHumanVariation.IRange;

    /**
     * The share of the delivery shown.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    share: number;
  }

  /** A defence timed against one placed strike. */
  export interface IDefend extends Pick<
    IAutoMovieMotionHumanPhasesReaction,
    "against" | "reading" | "movement" | "outcome"
  > {
    /** Duration from contact to release, independent of the approach. */
    hold: IAutoMovieMotionHumanPhases.Length;
    /** How long the return takes. */
    recovery: IAutoMovieMotionHumanPhases.Length;
  }

  /** The phases of a defence, each named for the instant it opens at. */
  export type DefencePhase = "waits" | "read" | "set" | "contact" | "release";

  /**
   * How a strike's contact is decided: a closed union on `type`.
   *
   * - `land`: the effector meets the target as authored.
   * - `stop`: the limb stops on the first performer it meets.
   * - `graze`: the effector glances off the region's edge and follows through.
   * - `miss`: the effector passes clear of the target by a stated gap.
   * - `feint`: the delivery is shown in part and withdrawn.
   * - `extend`: the effector is driven toward a point that meets nothing.
   */
  export type IOutcome =
    | IAutoMovieMotionHumanWeaponLand
    | IAutoMovieMotionHumanWeaponStop
    | IAutoMovieMotionHumanWeaponGraze
    | IAutoMovieMotionHumanWeaponMiss
    | IAutoMovieMotionHumanWeaponFeintOutcome
    | IAutoMovieMotionHumanWeaponExtend;

  /**
   * An effector driven through a target at speed and taken back.
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface IStrike<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The striking limb; absent only for a head strike, which the trunk carries. */
    limb?: AutoMovieHumanLimb;

    /**
     * The striking point: a surface of the limb, a held weapon's site, or a
     * point of the head. The palm or the sole when absent.
     */
    effector?: IAutoMovieMotionHumanEffector;

    /** The point struck: a person's region, a prop's affordance or a free point. */
    target: IAutoMovieMotionFrameTarget;

    /** How the contact is decided. */
    outcome: IOutcome;

    /**
     * Allow the meeting parry to carry the held blade aside while its
     * wielder keeps the grip. Requires a held effector, a choreographed
     * `land` at the parry, explicit zero `follow` and no return `end`.
     * The stopped strike alone gives no such permission.
     */
    taken?: true;

    /**
     * The effector's peak speed, metres per second, from a novice to an elite
     * on the `speed` axis. A limb strike needs it or `speed`; a head strike
     * reads neither.
     */
    peak?: IAutoMovieMotionHumanVariation.IRange;

    /**
     * The effector's speed at contact, metres per second, stated instead of
     * `peak`.
     *
     * @exclusiveMinimum 0
     */
    speed?: number;

    /**
     * Metres the effector runs on along `through` past the contact; as far as
     * its speed carries it when absent. The compiler brakes the effector from
     * its contact speed to rest over this travel, however short.
     *
     * @minimum 0
     */
    follow?: number;

    /**
     * Brace the wrist at this clinical flexion and forearm twist in degrees while the elbow
     * aims the hand's material point. The clavicle may follow through and
     * the arm returns to the preceding guard. Requires a pole and a timed
     * chamber without a separate wrist rotation.
     */
    brace?: { flexion: number; twist: number };

    /**
     * Authored instant at the end of positive follow-through, after `time`
     * and before a return `end`. With zero travel the turn is at contact.
     * If the strike times its own `through` event, the two must agree.
     */
    throughTime?: Instant;

    /** The instant the strike launches. */
    start: Instant;

    /** The planned contact, or the instant a feint is shown furthest. */
    time: Instant;

    /**
     * The instant the effector is back where the parts beneath hold it. It stays
     * where the blow left it when absent.
     */
    end?: Instant;

    /**
     * The direction the effector drives through the target, a unit vector in
     * the target's frame, whose -Y points into the surface. Straight on when
     * absent; a hook's arrives across the line, and an uppercut's rises.
     */
    through?: IAutoMovieVector3;

    /**
     * The effector's speed at contact as a share of its peak: a strike aims
     * through its target, so it lands still moving fast. When absent, the
     * limb's default: 0.78 for an arm (`strike.impactSpeed.arm`, a lead
     * straight punch; Liu et al. 2022), 0.55 for a leg
     * (`strike.impactSpeed.leg`, a roundhouse kick; Gavagan and Sayers 2017).
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    impact?: number;

    /**
     * The elbow or the knee at contact: a straight punch lands nearly
     * extended, a hook near a right angle (IBA coaching manual pp. 42 to 45).
     */
    bend?: IAutoMovieMotionHumanReach.IElbow;

    /**
     * Where the limb is staged before the delivery (a kick's chamber, a hook's
     * wind); the limb strikes from where it is when absent.
     */
    windup?: IAutoMovieMotionHumanReach.IWindup;

    /**
     * Authored instant at which the staged windup ends and delivery begins.
     * It precedes `time` and may equal `start` only when already in that
     * pose. If the strike times its own `windup` event, the two must agree.
     */
    windupTime?: Instant;

    /**
     * How far a held weapon turns from its windup to the contact, degrees, its
     * effector leading along `through`; it keeps its line when absent.
     */
    swing?: number;

    /** The landing offset intended on the target; its own point when absent. */
    aim?: IAim;

    /**
     * How the strike follows a moving target. `live` reads it through contact.
     * `launch` keeps the line predicted at `start`. `corrected` starts on that
     * line and adds each change after the performer's reaction delay (Flash and
     * Henis 1991). `live` when absent.
     */
    tracking?: "live" | "corrected" | "launch";

    /**
     * The feet that bear the body from the launch to the contact: a kick stands
     * on the other leg, and a jumping blow on none. The feet the parts beneath
     * plant when absent.
     */
    support?: "both" | "left" | "right" | "none";

    /**
     * What the body may do to bring the point within reach, in order, each by
     * the least that reaches; nothing when absent.
     */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];

    /**
     * The longest step a recourse may take, as a share of the entered stance's
     * length; 1 when absent.
     *
     * @exclusiveMinimum 0
     */
    stepLimit?: number;

    /**
     * How much of the strike its preparation shows, which a defence reads
     * ahead of it; nothing when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    telegraph?: number;
  }

  /** A landing point on a target's tangent plane. */
  export interface IAim {
    /** Along the target frame's +X, metres. */
    x: number;

    /** Along the target frame's +Z, metres. */
    z: number;

    /**
     * How widely repeats spread about that point, in [0, 1]: the performer's
     * seeded endpoint scatter within the struck region. No spread when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    variation?: number;

    /**
     * The skill in [0, 1] the spread is read at; the performer's when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    skill?: number;
  }
}
