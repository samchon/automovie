import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanLimb } from "./AutoMovieHumanLimb";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanDefenceOutcome } from "./IAutoMovieMotionHumanDefenceOutcome";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanReach } from "./IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanStrikingRecord } from "./IAutoMovieMotionHumanStrikingRecord";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * Props of `AutoMovieMotionHumanWeapon`: a strike driven onto a performer, a
 * prop or a point, a striking surface offered to the performance's joint
 * contact resolution, a feint's timing and a defence's outcome.
 *
 * Use `AutoMovieMotionHumanWeapon.strike` for a punch, a kick, a knee, an
 * elbow, a head butt or a weapon's cut or thrust, whenever the contact is a
 * blow. For a touch without force (a tap on a shoulder, a hand laid on a
 * table), use `AutoMovieMotionHumanReach.arm` instead. For a held tool working
 * a workpiece (a hammer on a nail, a saw on a board), use
 * `AutoMovieMotionHumanRepeat`, or `AutoMovieMotionHumanReach` with an `IHeld`
 * effector. `offer` is the weapon `strike` uses for a `stop`; call it directly
 * only for a striking surface whose path another owner plans.
 */
export namespace IAutoMovieMotionHumanWeapon {
  /**
   * What carries a weapon. A closed union, which grows by additive variants (a
   * held prop's blade joins it with the blade laws).
   */
  export type Source = ILimb;

  /**
   * A striking limb as a chain of three tapered capsules at the body's girths:
   * an arm's upper arm, forearm and fist, or a leg's thigh, shin and foot.
   */
  export interface ILimb {
    /** The variant's tag. */
    type: "limb";

    /** The limb. */
    limb: AutoMovieHumanLimb;
  }

  /**
   * A weapon offered over a window of the act.
   *
   * @template Instant The instants the phases name.
   */
  export interface IOffer<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The weapon. */
    weapon: Source;

    /** The instant the weapon becomes live, usually the strike's launch. */
    from: Instant;

    /**
     * The instant of the planned contact. The weapon stays live a settling tail
     * past it (`AutoMovieMotionHumanWeapon.offer`), so a contact made a little
     * late is still found.
     */
    to: Instant;

    /**
     * The strike's record, read on demand once the performance has resolved its
     * contacts. Absent when the weapon is not a strike an audit compares
     * against its plan.
     *
     * @returns The record.
     */
    record?(): IAutoMovieMotionHumanStrikingRecord.IRecord;
  }

  /** A strike's delivery re-timed as a feint. */
  export interface IFeint {
    /** The full delivery's time, seconds, positive. */
    delivery: number;

    /** The share of the delivery shown, in (0, 1). */
    share: number;
  }

  /** A defence decided against one strike. */
  export interface IDefend {
    /** The strike's timing. */
    attack: IAttack;

    /** The defence's own movement time, seconds, positive. */
    movement: number;

    /**
     * The outcome the author forces. Drawn from the defender's skill when
     * absent.
     */
    forced?: IAutoMovieMotionHumanDefenceOutcome.Outcome;
  }

  /**
   * A strike's timing, as a defence reads it: film seconds, read from the
   * attacker's placed strike, because the defence reads another performer's
   * act rather than its own instants.
   */
  export interface IAttack {
    /** The film second the strike launches. */
    launch: number;

    /** The film second it makes contact; after the launch. */
    hit: number;

    /** How much of the strike its preparation shows, in [0, 1]. */
    telegraph: number;

    /**
     * The factors the strike's duration may be stretched by to meet a forced
     * outcome, low then high, containing 1. None when absent.
     */
    stretch?: readonly [number, number];
  }

  /**
   * How a strike's contact is decided: a closed union on `type`.
   *
   * - `land`: the effector reaches the target at `at` as authored.
   * - `stop`: the performance commits the first surface the weapon meets.
   * - `graze`: the effector glances off the region's edge and follows through.
   * - `miss`: the effector passes clear of the target by a stated gap.
   * - `feint`: the delivery is shown in part and withdrawn.
   */
  export type Outcome = ILand | IStop | IGraze | IMiss | IFeintOutcome;

  /**
   * A choreographed contact: the effector reaches the target at `at` as
   * authored, and no weapon is offered. Use it when the outcome is the
   * author's, such as a stage slap, a pulled punch or a cut that stops at a
   * parry the choreography places.
   */
  export interface ILand {
    /** The variant's tag. */
    type: "land";
  }

  /**
   * A resolved contact: the striking limb is offered as a weapon
   * (`AutoMovieMotionHumanWeapon.offer`), the performance commits the first
   * surface it meets (a guard on the line, a partner's own strike, the
   * target), and while the struck surface moves away (a head snapping back, a
   * guard driven in) the limb rides it outward, never through it, until its
   * own recoil withdraws past it. A weapon that meets nothing follows its path
   * through `at`. Only a limb effector can be offered.
   */
  export interface IStop {
    /** The variant's tag. */
    type: "stop";
  }

  /**
   * A glancing blow: the effector passes one effector width beside `aim`,
   * across the line, brushes the region's edge without stopping and follows
   * through, and no weapon is offered.
   */
  export interface IGraze {
    /** The variant's tag. */
    type: "graze";
  }

  /**
   * A choreographed miss, the stage blow that sells a hit without touching:
   * the effector's path passes across in front of the target, `clearance`
   * from its surface at `at`, follows through, and no weapon is offered. The
   * part emits `passed` at `at`, so a partner's reaction and its knap land on
   * that instant. A real exchange's miss is not authored: it comes from a
   * `stop` whose weapon meets nothing because the partner slipped.
   */
  export interface IMiss {
    /** The variant's tag. */
    type: "miss";

    /**
     * The gap between the effector and the target's surface where the path
     * passes nearest, metres; positive. Stage sources disagree, so the
     * choreography states it: a face blow misses by 0.15 to 0.2 m or more
     * (Liles), by no more than 0.1 to 0.15 m so it still reads as a hit
     * (Lecure), and never nearer than an outstretched hand span from the chin
     * or nose (BYU Theatre Education); a swing over a duck passes 0.2 to
     * 0.3 m above the head.
     */
    clearance: number;
  }

  /**
   * A feinted strike: the delivery is shown up to `share` of its way toward
   * the target and withdrawn, no weapon is offered, and the part emits
   * `shown` at `at` instead of a contact.
   */
  export interface IFeintOutcome {
    /** The variant's tag. */
    type: "feint";

    /**
     * The share of the delivery shown, in (0, 1): 0.3 for a flinch of the
     * shoulder, 0.6 for a punch drawn back halfway to the target.
     */
    share: number;
  }

  /**
   * A strike: a limb's effector driven onto a target at speed and back, with
   * its contact decided by `outcome`.
   *
   * The result is one part:
   *
   * - Channels: the striking limb, from the shoulder or the hip to the
   *   striking surface. The path is `AutoMovieMotionHumanReach.strike`'s: its
   *   run toward the contact takes half the time from `from` to `at`, or less
   *   when the effector's travel to the target is shorter, and the
   *   follow-through is the rest of that run's minimum-jerk unit. For a
   *   target the entry posture reaches, it is shortened to the limb's reach
   *   left past the contact (its slack there), no shorter than the defaults'
   *   `contact.point`; a target another part brings within reach (a step in)
   *   keeps the unit's own.
   * - Weapon: with a `stop` outcome, the striking limb from `from` until `at`
   *   plus the defaults key `weapon.tail` (`AutoMovieMotionHumanWeapon.offer`).
   *   With any other outcome, none.
   * - Event, the act's decisive instant, at `at`: `contact` for `land`, `stop`
   *   and `graze`; `shown` for a `feint`; `passed` for a `miss`, the instant a
   *   partner's reaction and its knap read. A `stop`'s committed contact is in
   *   its record.
   * - Record: with a `stop`, the strike record (the effector, the target, the
   *   outcome, the contact's instant and speed, and `aim`), so an audit
   *   compares what landed against what the strike meant.
   * - Defaults reported: `strike.impactSpeed.arm` or `strike.impactSpeed.leg`
   *   when `impact` is absent, and `weapon.tail` for a `stop`.
   *
   * Refusals, each with the fix to apply:
   *
   * - `parameter` (axis `from`) for instants out of order: name them in the
   *   order `from`, `via.at`, `at`, `to`.
   * - `parameter` (axis `to`) when the follow-through would end after `to`:
   *   move the return later.
   * - `parameter` (axis `impact`) for a share outside (0, 1]: state one, such
   *   as 0.78 for a straight punch or 0.55 for a roundhouse kick.
   * - `parameter` (axis `outcome.share`) for a feint's share outside (0, 1):
   *   show part of the delivery, such as 0.4.
   * - `parameter` (axis `outcome.clearance`) for a miss's clearance that is
   *   not positive: state the gap in metres, such as 0.15 across a face.
   * - `parameter` (axis `through`) for a zero direction or one that leaves
   *   the surface (a non-negative Y in the target's frame): point it into the
   *   surface; -Y is straight on.
   * - `parameter` (axis `limb`) for a limb surface with no limb named.
   * - `parameter` (axis `outcome`) for a head strike that would `stop` or
   *   `graze`: use `land`.
   * - `parameter` (axis `effector`) for an effector that is not on the
   *   striking limb, and for a held weapon with a `stop`, whose weapon is
   *   offered only as a limb's capsules: use `land` for a held weapon's blow.
   * - Every refusal of `AutoMovieMotionHumanReach.strike` for the path, such
   *   as `reach` (axis `goal.target`) when the target lies beyond the limb at
   *   `at`: step in first with `AutoMovieMotionHumanStep`, or strike from
   *   nearer.
   *
   * Variation:
   *
   * - Sequencing: the limb recruits the chain from the pelvis to the striking
   *   segment as the performer's skill recruits it
   *   (`AutoMovieMotionHumanVariation.coordination`, through
   *   `AutoMovieMotionHumanReach.strike`). The decisive instant `at` and the
   *   contact speed stay as given.
   * - Speed: the contact speed is `peak` read at the performer's skill on the
   *   `speed` axis, times `impact`.
   * - Landing: the landing offset scatters about `aim` by one draw of
   *   `AutoMovieMotionHumanVariation.accuracy`, on the target's tangent plane.
   *   A `miss` keeps only the outward part of its draw, so no seed brings a
   *   stage blow nearer than its clearance.
   * - `impact` takes no skill range: the share is the same across skill (5.557
   *   of 7.162 m/s, 0.776, for elite boxers; 4.874 of 6.317 m/s, 0.772, for
   *   national juniors; Liu et al. 2022).
   * - A refusal never depends on the seed: every check reads the authored
   *   values before any draw.
   *
   * Sources: Liu, Zhu, Chen, Deng, Ma and Zhao 2022, "Biomechanics of the lead
   * straight punch of different level boxers", Frontiers in Physiology 13,
   * 1015154 (the contact speed share and the peak fist speed); Gavagan and
   * Sayers 2017, "A biomechanical analysis of the roundhouse kicking technique
   * of expert practitioners", PLoS ONE 12(8), e0182645 (the kick's share);
   * Putnam 1993 (the proximal-to-distal sequence); IBA coaching manual pp. 42
   * to 45 (a punch's elbow at contact); Liles, "Stage Combat Terminology";
   * Lecure 1996, "Pull Your Punches", Stage Directions; and the BYU Theatre
   * Education stage combat units (a stage miss's clearance).
   *
   * @template Instant The instants the phases name.
   */
  export interface IStrike<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The striking limb; absent only for a head strike. */
    limb?: AutoMovieHumanLimb;

    /**
     * The striking surface on `limb`: a hand surface (the fist, the palm heel,
     * the knife edge), the foot's ball, heel or instep, a knee, an elbow, a
     * forearm, or for an arm a held weapon's site (`IHeld`: a blade's point, a
     * stick's tip). The hand's palm (or the foot's sole) when absent.
     *
     * A head point (`IHead`, the forehead for a head butt) strikes with no
     * limb: the trunk's hinge about the hips carries it onto the target
     * (`AutoMovieMotionHumanTrunk.lean`'s `within`), full at `at` and released
     * by `to`. It lands, misses or feints; a `stop` or a `graze` is refused on
     * `outcome`, since the head offers no limb capsules and no width to glance
     * by. `peak`, `impact`, `bend` and `windup` do not apply to it.
     */
    effector?: IAutoMovieMotionHumanEffector;

    /**
     * The point struck: a performer's body region (`ISite`), a prop's
     * affordance or a free point, read live until `at`.
     */
    target: IAutoMovieMotionFrameTarget;

    /** How the contact is decided. */
    outcome: Outcome;

    /**
     * The effector's peak speed, metres per second, as the law's cited range
     * from a novice to an elite on the `speed` axis, such as a lead straight
     * punch's (Liu et al. 2022: 6.317 m/s for national juniors, 7.162 m/s for
     * elite boxers).
     */
    peak: IAutoMovieMotionHumanVariation.IRange;

    /** The instant the strike launches. */
    from: Instant;

    /**
     * The planned contact, the act's decisive instant; with a `feint`, the
     * instant the delivery is shown furthest.
     */
    at: Instant;

    /** The instant the effector is back at the guard, the chamber or rest. */
    to: Instant;

    /**
     * The direction the effector drives through the target, a unit vector in
     * the target's frame, whose -Y points into the surface. Straight on (-Y)
     * when absent; a hook's arrives across the line, and an uppercut's rises.
     */
    through?: IAutoMovieVector3;

    /**
     * The effector's speed at contact as a share of its peak, in (0, 1]: a
     * strike aims through its target, so it lands still moving fast. When
     * absent, the defaults key of the limb: `strike.impactSpeed.arm` for an
     * arm (0.78, a lead straight punch; Liu et al. 2022),
     * `strike.impactSpeed.leg` for a leg (0.55, a roundhouse kick; Gavagan and
     * Sayers 2017).
     */
    impact?: number;

    /**
     * The limb's middle joint at contact, the elbow or the knee: a straight
     * punch lands nearly extended, a hook near a right angle (IBA coaching
     * manual pp. 42 to 45). When absent, the bend the limb has at `from`.
     */
    bend?: IAutoMovieMotionHumanReach.Elbow;

    /**
     * The hand's (or foot's) attitude and the elbow's (or knee's) bend at the
     * wind-up, from which the strike stages them toward the contact's (a
     * kick's chamber, a hook's wind); both keep the contact's when absent.
     */
    windup?: IAutoMovieMotionHumanReach.IWindup;

    /**
     * The landing offset intended on the target, metres on its tangent plane
     * from its own point. The target's own point when absent. The strike
     * record reports it.
     */
    aim?: IAim;
  }

  /**
   * A landing offset on a target's tangent plane: the X and Z axes of the
   * target's frame, whose +Y is the surface's outward normal.
   */
  export interface IAim {
    /** Along the frame's +X, metres. */
    x: number;

    /** Along the frame's +Z, metres. */
    z: number;
  }
}
