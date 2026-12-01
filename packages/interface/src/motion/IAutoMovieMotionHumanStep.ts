import type { IAutoMovieMotionHumanGait } from "./IAutoMovieMotionHumanGait";
import type { IAutoMovieMotionHumanWalkFacingYaw } from "./IAutoMovieMotionHumanWalkFacingYaw";
import type { IAutoMovieMotionHumanVariationProfile } from "./IAutoMovieMotionHumanVariationProfile";
import type { IAutoMovieMotionHumanStepMediumWind } from "./IAutoMovieMotionHumanStepMediumWind";
import type { IAutoMovieMotionHumanStepMediumWater } from "./IAutoMovieMotionHumanStepMediumWater";
import type { IAutoMovieMotionHumanStepMediumGround } from "./IAutoMovieMotionHumanStepMediumGround";
import type { IAutoMovieMotionHumanStepLocomoted } from "./IAutoMovieMotionHumanStepLocomoted";
import type { IAutoMovieMotionHumanMeasureFailure } from "./IAutoMovieMotionHumanMeasureFailure";
import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionFrameTargetSite } from "./IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionGround } from "./IAutoMovieMotionGround";
import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanClimbStairs } from "./IAutoMovieMotionHumanClimbStairs";
import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanGuard } from "./IAutoMovieMotionHumanGuard";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanWalkGait } from "./IAutoMovieMotionHumanWalkGait";
import type { IAutoMovieMotionHumanWalkParams } from "./IAutoMovieMotionHumanWalkParams";

/**
 * Fighting-stance footwork: steps that keep the stance, the foot on the side of
 * travel moving first and the other following to restore the stance without
 * crossing (IBA coaching manual pp. 36 to 39: forward, the lead foot then the
 * rear; back, the rear then the lead; sideways, the near foot then the far).
 *
 * Each step moves the whole stance by its length along its line from the rear
 * foot to the lead: the first foot swings in the first half of the step, the
 * second follows in the second once the first has landed, each on a
 * minimum-jerk path lifted clear of the floor, while the root follows the mean
 * of the two feet and the gloves keep the guard. The step length defaults to
 * `step.stanceShare` of the stance and the step period to `step.period`, about
 * three steps a second, inside the 2 to 3.5 steps a second of the ring-movement
 * reading. A turn in place pivots on the lead foot's ball; a changed lead lands
 * the last step mirrored.
 */
export namespace IAutoMovieMotionHumanStep {
  /** A gait and any support that carries its whole route. */
  export interface IGait {
    /** The speed, footprints, stance, swing and upper-body gait. */
    gait: IAutoMovieMotionHumanWalkGait;

    /** The support prop; the fixed ground when absent. */
    on?: IAutoMovieMotionHumanWalkParams.IOn;
  }

  /**
   * Travel to a root frame in whole steps over a window
   * (`AutoMovieMotionHumanStep.toward`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IToward<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The root frame to arrive at; its heading is the facing on arrival. */
    target: IAutoMovieMotionFrameTarget;
    /** The instant the first step lifts. */
    from: Instant;
    /** The instant the last step lands. */
    to: Instant;
  }

  /**
   * A push caught with capture steps.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICapture<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
    /** The impulse, newton-seconds, world. */
    impulse: IAutoMovieVector3;
    /** The instant it acts. */
    at: Instant;
  }

  /**
   * One fighting-stance step that keeps the stance
   * (`AutoMovieMotionHumanStep.shuffle`): the foot nearer the direction of
   * travel moves first, and the other follows it, stepping or dragged, without
   * crossing (IBA coaching manual pp. 36 to 39).
   *
   * @template Instant The instants the phases name.
   */
  export interface IShuffle<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * How far the stance travels in each step, metres, world; its vertical
     * part is ignored. Each moving foot lands this far from where the turned
     * stance would put it, and the root follows the mean of the two feet's
     * travel, so it stays over the base. It may be zero only for a step that
     * turns, changes lead or lands a foot an interrupted step left in the air;
     * that foot lands first, at the height the other foot bears at.
     */
    travel: IAutoMovieVector3;

    /**
     * The foot that moves first; when absent, the foot whose ankle lies
     * farther along the travel (the lead stepping forward, the rear stepping
     * back, the near foot stepping sideways).
     */
    first?: "left" | "right";

    /** The instant the first foot lifts. */
    from: Instant;

    /** The instant the first foot lands. */
    to: Instant;

    /**
     * How the other foot follows; it stays where it stood when absent, as a
     * step-in that lengthens the stance does.
     */
    follow?: IFollow<Instant>;

    /**
     * How many times the step repeats, back to back, a whole number of at
     * least 1; 1 when absent. Each repetition takes the span from `from` to the
     * later of `to` and the follow's end, and the event `step<k>` names the end
     * of the k-th; the phases must last them all.
     */
    count?: number;

    /**
     * The stance's turn about world +Y per step, degrees, positive toward the
     * performer's left; 0 when absent. The stance turns about `pivot`'s ball,
     * or about the middle of the two ankles when absent, and the root's
     * heading turns with it.
     */
    turn?: number;

    /**
     * The foot whose ball stays on the floor while the stance turns about it
     * (a stationary turn on the lead foot); that foot turns in place and does
     * not swing. None when absent.
     */
    pivot?: "left" | "right";

    /**
     * With a `pivot`, leaves the other foot to another part (a kick's leg in
     * the air while the body turns on the support foot): the step writes only
     * the pivot foot and the root, and publishes no plant for the other foot.
     * Both feet when absent.
     */
    free?: boolean;

    /**
     * The lead to finish with, on the last step: when it differs from the
     * entry's, each foot of the last step lands on the mirror, across the
     * facing through the stance's middle, of where the other foot stood, so
     * the stance changes lead. The entry's lead when absent.
     */
    lead?: "left" | "right";
  }

  /**
   * How the following foot of a shuffle restores the stance.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFollow<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /**
     * `step`: lifted clear of the floor by `step.clearance` once the first foot
     * has landed, so the weight moves to the landed foot before the trailing
     * one lifts. `drag`: slid along the floor, which may begin while the first
     * foot is still in the air (the stepping jab's rear-foot drag, from
     * mid-delivery to mid-return).
     */
    type: "step" | "drag";

    /** The instant the foot starts to follow. */
    from: Instant;

    /** The instant it stands again. */
    to: Instant;
  }

  /**
   * The stepping a flight of stairs takes (`AutoMovieMotionHumanStep.climbing`):
   * the flight's tread count and the stepping pattern.
   */
  export interface IClimbing {
    /** The flight's treads, a whole number, 1 or more. */
    count: number;

    /**
     * One foot per tread (`stepOverStep`) or both feet on each
     * (`stepByStep`); `stepOverStep` when absent.
     */
    pattern?: "stepOverStep" | "stepByStep";
  }

  /** How long a flight's climb takes at the body's stair cadence. */
  export interface IClimbed {
    /** The steps, one foot moving per step. */
    steps: number;

    /** The steps' seconds, from the first lift to the last tread contact. */
    seconds: number;

    /** The settle on the last tread after arriving, seconds (`stairs.settle`). */
    settle: number;
  }

  /**
   * A flight of stairs climbed up or down from the act's start, one foot per
   * step (`AutoMovieMotionHumanStep.climb`): the flight, the pattern, the lead
   * foot, the prop the treads belong to and the handrail, as the climbing law
   * takes them.
   *
   * @template Instant The instants the phases name.
   */
  export interface IClimb<Instant extends string = IAutoMovieMotionHumanPhases.Instant>
    extends Omit<IAutoMovieMotionHumanClimbStairs.IParams, "manner"> {
    /** The act's phases; the climb starts at their start. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The instant the last foot lands on the last tread. Skill and seed can
     * move the intermediate steps within this window. The feet hold the last
     * tread from this instant to the phases' end.
     */
    to: Instant;
  }

  /** The base poses to try for a set of goals (`AutoMovieMotionHumanStep.stance`). */
  export interface IStanceProps {
    /** The goals every candidate must bring within reach. */
    goals: readonly IAutoMovieMotionHumanEffectorGoal[];
    /** The candidates in the order tried. */
    candidates: readonly ("stay" | "step")[];
  }

  /** The chosen base pose. */
  export interface IStance {
    /** The candidate chosen. */
    candidate: "stay" | "step";
    /** The root frame of the stance, world. */
    root: IAutoMovieRigidTransform;
  }

  /** Parameters. */
  export interface IParams {
    /** The direction in the stance's own frame. */
    direction: "forward" | "back" | "left" | "right";

    /**
     * How many steps, a whole number of at least 1; 1 when absent. Each step
     * takes the default `step.period` (0.35 s, about three steps a second), so
     * the phrase lasts `steps` times that.
     */
    steps?: number;

    /**
     * Each step's length, metres, at most the length of the stance the
     * performer stands in. A turning or lead-changing phrase may be in place
     * (zero). When absent, turns and lead changes stay in place and straight
     * steps travel `step.stanceShare` (a half) of that stance's length.
     */
    length?: number;

    /**
     * Heading change about world +Y, degrees across the phrase. Positive turns
     * toward the performer's left. Minus 90 to 90 degrees per step. Zero when
     * absent. The motion plan admits the per-step bound.
     */
    turn?: number;

    /** Lead to finish with on the last step. The current lead when absent. */
    lead?: "left" | "right";

    /**
     * Sporting guard carried through the phrase. Boxing is closer to the face.
     * Kickboxing uses the existing, more open guard. Absent uses the existing
     * guard.
     */
    guard?: IAutoMovieMotionHumanGuard.Style;
  }

  /**
   * A stride over an obstacle (`AutoMovieMotionHumanStep.over`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IOver<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The four instants of the two swings. */
    at: IOverAt<Instant>;

    /** The obstacle prop's subject. */
    obstacle: string;

    /** The leading foot; the right when absent. */
    lead?: AutoMovieHumanSide;
  }

  /**
   * The instants of a stride over an obstacle.
   *
   * @template Instant The instants the phases name.
   */
  export interface IOverAt<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The lead foot leaves the floor. */
    leadToeOff: Instant;

    /** The lead foot lands beyond the obstacle. */
    leadContact: Instant;

    /** The trail foot leaves the floor. */
    trailToeOff: Instant;

    /** The trail foot lands. */
    trailContact: Instant;
  }

  /** The obstacle whose stride `AutoMovieMotionHumanStep.measureOver` times. */
  export interface IMeasureOver {
    /** The obstacle prop's subject. */
    obstacle: string;
  }

  /** How long each swing over an obstacle takes, seconds. */
  export interface IOverMeasure {
    /** The lead foot's swing, seconds. */
    lead: number;

    /** The trail foot's swing, seconds. */
    trail: number;
  }

  /**
   * One foot crossed behind the other (`AutoMovieMotionHumanStep.cross`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ICross<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The foot lands across. */
    at: Instant;

    /** The stepping foot. */
    side: AutoMovieHumanSide;

    /** Metres the foot crosses past the other foot's line, positive. */
    by: number;
  }

  /**
   * Walking with a partner at a kept offset (`AutoMovieMotionHumanStep.follow`).
   *
   * Use it for a hostage walked backward by its holder, and for a conga
   * line: each dancer follows the one ahead.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFollowPartner<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The partner's subject. */
    partner: string;

    /** The following starts; the offset to the partner's root is read here. */
    from: Instant;

    /** The following ends. */
    to: Instant;
  }

  /**
   * A lunge onto the leading foot (`AutoMovieMotionHumanStep.lunge`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILunge<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The leading foot. */
    side: AutoMovieHumanSide;

    /** Metres the leading foot lands ahead of where it left, positive. */
    travel: number;

    /** The leading foot leaves. */
    from: Instant;

    /** The leading foot lands. */
    at: Instant;

    /** Both feet are back; the lunge holds to the act's end when absent. */
    back?: Instant;
  }

  /**
   * How a locomotion travels: forward on a walk or run, with the knees kept
   * bent (`crouch`), sideways without crossing the feet (`shuffle`), backward
   * (`backpedal`), on one foot (`hop`), alternately stepping and hopping
   * (`skip`), one foot always ahead (`gallop`), or face down on the forearms
   * (`prone`).
   */
  export type LocomoteMode =
    | "walk"
    | "run"
    | "crouch"
    | "shuffle"
    | "backpedal"
    | "hop"
    | "skip"
    | "gallop"
    | "prone";

  /** What a locomotion moves through or on. */
  export type IMedium =
    | IAutoMovieMotionHumanStepMediumWind
    | IAutoMovieMotionHumanStepMediumWater
    | IAutoMovieMotionHumanStepMediumGround;

  /** A locomotion, as `AutoMovieMotionHumanStep.measureLocomote` takes it. */
  export interface IMeasureLocomote {
    /** How the body travels. */
    mode: LocomoteMode;

    /**
     * Ground points passed after the entry, world metres. A point behind the
     * body reverses it. In place when absent.
     */
    path?: readonly IAutoMovieVector3[];

    /**
     * Cycles performed in place, at least 1; read only without a path. One
     * when absent.
     */
    cycles?: number;

    /**
     * Metres per second, positive, or a walk's pace; the mode's comfortable
     * speed when absent.
     */
    speed?: number | IAutoMovieMotionHumanGait.WalkPace;

    /**
     * The step's scale at the same speed, in [0.6, 1.3]; 1 when absent.
     */
    stride?: number;

    /** The arms' swing scale, in [0, 2]; 1 when absent. */
    armSwing?: number;

    /** Degrees the elbows are held out from the body, in [0, 30]; 0 when absent. */
    elbows?: number;

    /**
     * The heading at arrival, degrees about +Y; as `facing` leaves it when
     * absent.
     */
    face?: number;

    /**
     * Where the chest faces: along the path, toward a live target, or a
     * heading in degrees. `path` when absent.
     */
    facing?:
      | "path"
      | IAutoMovieMotionFrameTarget
      | IAutoMovieMotionHumanWalkFacingYaw;

    /**
     * How a corner is turned: in steps, on one planted foot, or about the
     * heels and balls in place. Chosen by the angle when absent.
     */
    turn?: "step" | "pivot" | "spin";

    /** Whether the body enters already travelling; from rest when absent. */
    start?: "rest" | "moving";

    /** Whether the body leaves travelling; to rest when absent. */
    stop?: "rest" | "moving";

    /** The foot that leads or hops; chosen by the path when absent. */
    lead?: AutoMovieHumanSide;

    /** The terrain the feet are fitted to; the scene's floor when absent. */
    ground?: IAutoMovieMotionGround;

    /** What the body moves through; air and firm ground when absent. */
    medium?: readonly IMedium[];

    /** The carried mass, kilograms, 0 or more; it slows the pace. 0 when absent. */
    load?: number;

    /** The body's gait profile; an able adult's when absent. */
    profile?: IAutoMovieMotionHumanVariationProfile;
  }

  /** One landing of a locomotion. */
  export interface ILocomoteFootfall {
    /** The foot, or the forearm in `prone`. */
    side: AutoMovieHumanSide;

    /** Seconds from the first foot's leaving. */
    seconds: number;

    /** The contact point, world metres. */
    point: IAutoMovieVector3;
  }

  /** `measureLocomote`'s result. */
  export type ILocomoteMeasure =
    | IAutoMovieMotionHumanStepLocomoted
    | IAutoMovieMotionHumanMeasureFailure;

  /**
   * A locomotion between two instants (`AutoMovieMotionHumanStep.locomote`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILocomote<Instant extends string = IAutoMovieMotionHumanPhases.Instant>
    extends IMeasureLocomote {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The first foot leaves. */
    from: Instant;

    /** The last foot has landed. */
    to: Instant;
  }

  /**
   * A step onto a support that moves, or off one
   * (`AutoMovieMotionHumanStep.board`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IBoard<Instant extends string = IAutoMovieMotionHumanPhases.Instant> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** Where each foot lands, read live: on a carrier, a dock or the floor. */
    onto: IAutoMovieMotionHumanBase.IFootTargets;

    /** The foot that steps first; the nearer one when absent. */
    lead?: AutoMovieHumanSide;

    /** The leading foot leaves. */
    from: Instant;

    /** The leading foot lands. */
    at: Instant;

    /** The trailing foot lands. */
    to: Instant;

    /** Grips taken before `from` and held to `to`; none when absent. */
    hands?: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite>
    >;
  }
}
