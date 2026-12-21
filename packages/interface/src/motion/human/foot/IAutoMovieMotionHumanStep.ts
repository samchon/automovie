import type { IAutoMovieMotionError } from "../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../errors/IAutoMovieResult";
import type { IAutoMovieMotionHumanPreparedPart } from "../performance/IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieMotionHumanEffectorGoal } from "../templates/interaction/IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanWalkGait } from "../templates/locomotion/IAutoMovieMotionHumanWalkGait";
import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionGround } from "../../trajectory/IAutoMovieMotionGround";
import type { IAutoMovieMotionHumanBase } from "../authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanVariationProfile } from "../authoring/IAutoMovieMotionHumanVariationProfile";
import type { IAutoMovieMotionHumanGait } from "../locomotion/IAutoMovieMotionHumanGait";
import type { IAutoMovieMotionHumanGuard } from "../templates/interaction/IAutoMovieMotionHumanGuard";
import type { IAutoMovieMotionHumanClimbStairs } from "../templates/locomotion/IAutoMovieMotionHumanClimbStairs";
import type { IAutoMovieMotionHumanCrossing } from "../templates/locomotion/IAutoMovieMotionHumanCrossing";
import type { IAutoMovieMotionHumanWalkableFloor } from "../templates/locomotion/IAutoMovieMotionHumanWalkableFloor";
import type { IAutoMovieMotionHumanWalkFacingYaw } from "../templates/locomotion/IAutoMovieMotionHumanWalkFacingYaw";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanStepMediumGround } from "./IAutoMovieMotionHumanStepMediumGround";
import type { IAutoMovieMotionHumanStepMediumWater } from "./IAutoMovieMotionHumanStepMediumWater";
import type { IAutoMovieMotionHumanStepMediumWind } from "./IAutoMovieMotionHumanStepMediumWind";

/**
 * Contracts of stepping (`AutoMovieMotionHumanStep`): walks, steps toward a
 * frame, a push caught by stepping, fighting-stance footwork, strides over
 * obstacles, stairs, lunges and steps between moving supports.
 */
export namespace IAutoMovieMotionHumanStep {
  /** A complete gait and the time its action clock must reach. */
  export interface IGaitPart extends IAutoMovieMotionHumanPreparedPart {
    /** The gait's end in seconds from its start. */
    end: number;
  }

  /** Where the rig can start relative to the fixed near edge, in metres. */
  export interface IStandOff {
    /** The farthest entered toe projected along the crossing. */
    minimum: number;

    /** The farthest near edge that still permits a landing beyond the obstacle. */
    maximum: number;

    /** The measured near edge of the named obstacle at the current entry. */
    actual: number;
  }

  /** A gait and any support that carries its whole route. */
  export interface IGait<
    Gait extends IAutoMovieMotionHumanWalkGait | IAutoMovieMotionHumanGait.RunPace =
      IAutoMovieMotionHumanWalkGait | IAutoMovieMotionHumanGait.RunPace,
  > {
    /** The custom gait or a named running pace. */
    gait: Gait;

    /** The support prop; the fixed ground when absent. */
    on?: IAutoMovieMotionHumanWalkParams.IOn;
  }

  /** One landing of a locomotion. */
  export interface ILocomoteFootfall {
    /** The foot, or the forearm in `prone`. */
    side: AutoMovieHumanSide;

    /** Seconds from the first foot's leaving. */
    time: number;

    /** The contact point, world metres. */
    point: IAutoMovieVector3;
  }

  /** A complete walking base and the clock that starts it at entry. */
  export interface IPreparedWalk {
    /** The walk's clock from its entry through its final footfall. */
    phases: IAutoMovieMotionHumanPhases<"start" | "travel" | "end">;

    /** The walking base and its footfalls and plants. */
    base: IAutoMovieMotionHumanPreparedPart;
  }

  /**
   * The stepping a flight of stairs takes (`AutoMovieMotionHumanStep.climbing`):
   * the flight's tread count and the stepping pattern.
   */
  export interface IClimbing {
    /**
     * The flight's treads, a whole number, 1 or more.
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * One foot per tread (`stepOverStep`) or both feet on each
     * (`stepByStep`); `stepOverStep` when absent.
     */
    pattern?: "stepOverStep" | "stepByStep";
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

  /** A foot schedule prepared before the surrounding clock is placed. */
  export interface IPreparedLocomotion {
    /** The schedule's last landing, in seconds from the first lift. */
    end: number;

    /** Place this schedule in the action's clock, retaining its entered pose on refusal. */
    place<Instant extends string>(
      window: ILocomoteWindow<Instant>,
    ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null>;
  }

  /**
   * The clock window of a prepared locomotion.
   *
   * @template Instant The instants the phases name.
   */
  export interface ILocomoteWindow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The first foot leaves. */
    start: Instant;

    /** The last foot has landed. */
    end: Instant;
  }

  /**
   * Travel to a root frame in whole steps over a window.
   *
   * @template Instant The instants the phases name.
   */
  export interface IToward<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The root frame to arrive at; its heading is the facing on arrival. */
    target: IAutoMovieMotionFrameTarget;

    /** The instant the first step lifts. */
    start: Instant;

    /** The instant the last step lands. */
    end: Instant;
  }

  /**
   * A push caught by stepping.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICapture<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The impulse, newton-seconds, world. */
    impulse: IAutoMovieVector3;

    /** The instant it acts. */
    time: Instant;

    /** The instant the body stands again. */
    end: Instant;
  }

  /**
   * One fighting-stance step that keeps the stance.
   *
   * The foot nearer the direction of travel moves first. The other follows
   * without crossing (IBA coaching manual pp. 36 to 39).
   *
   * @template Instant The instants the phases name.
   */
  export interface IShuffle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * How far the stance travels in each step: world metres, whose vertical part
     * is ignored, or a direction of the stance itself. Each moving foot lands this
     * far from where the turned stance would put it. Without travel, turn or a
     * change of lead, planted feet stay and a lifted foot lands.
     */
    travel: IAutoMovieVector3 | IStanceTravel;

    /** Glide the first foot along the floor instead of lifting it; false when absent. */
    slide?: boolean;

    /**
     * The foot that moves first; when absent, the foot whose ankle lies
     * farther along the travel (the lead stepping forward, the rear stepping
     * back, the near foot stepping sideways).
     */
    first?: AutoMovieHumanSide;

    /** The instant the first foot lifts. */
    start: Instant;

    /** The instant the first foot lands. */
    end: Instant;

    /**
     * How the other foot follows; it stays where it stood when absent, as a
     * step-in that lengthens the stance does.
     */
    follow?: IFollow<Instant>;

    /**
     * How many times the step repeats back to back; 1 when absent. The event
     * `step<k>` names the k-th's end.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;

    /**
     * The stance's turn about world +Y per step, degrees, positive toward the
     * performer's left; 0 when absent. The stance turns about `pivot`'s ball,
     * or about the middle of the two ankles when absent.
     */
    turn?: number;

    /**
     * The foot whose ball stays on the floor while the stance turns about it. It
     * turns in place with its heel raised and does not swing. None when absent.
     */
    pivot?: AutoMovieHumanSide;

    /**
     * With a `pivot`, whether the other foot is left to another part, such as
     * a kick's leg in the air while the body turns on the support foot. Both feet
     * are stepped when absent.
     */
    free?: boolean;

    /**
     * The lead to finish with, on the last step. When it differs from the
     * entry's, each foot lands where the other stood, mirrored across the
     * facing. The entry's lead when absent.
     */
    lead?: AutoMovieHumanSide;
  }

  /** A travel along a direction of the stance the performer is entered in. */
  export interface IStanceTravel {
    /** The variant's tag. */
    type: "stance";

    /** The direction: forward runs from the rear foot to the lead one. */
    direction: "forward" | "back" | "left" | "right";

    /**
     * Metres or a share of stature; the share `step.stanceShare` of the stance's
     * own length when absent.
     */
    length?: number | { stature: number };
  }

  /**
   * How the following foot of a shuffle restores the stance.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFollow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * How the foot follows:
     *
     * - `step`: lifted clear once the first foot has landed, so the weight moves to
     *   it first;
     * - `drag`: slid along the floor, possibly while the first foot is still
     *   in the air, as a stepping jab's rear foot.
     */
    type: "step" | "drag";

    /** The instant the foot starts to follow. */
    start: Instant;

    /** The instant it stands again. */
    end: Instant;
  }

  /**
   * A flight of stairs climbed up or down from the act's start, one foot per
   * step.
   *
   * @template Instant The instants the phases name.
   */
  export interface IClimb<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends Omit<IAutoMovieMotionHumanClimbStairs.IParams, "manner"> {
    /** The act's phases; the climb starts at their start. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /**
     * The instant the last foot lands on the last tread. The feet hold that tread
     * until the phases end.
     */
    end: Instant;
  }

  /** The parameters of a fighting-stance footwork phrase. */
  export interface IParams {
    /** The direction in the stance's own frame. */
    direction: "forward" | "back" | "left" | "right";

    /**
     * How many steps, a whole number of at least 1; 1 when absent. Each step
     * takes the default `step.period` (0.35 s, about three steps a second), so
     * the phrase lasts `steps` times that.
     * @minimum 1
     * @multipleOf 1
     */
    steps?: number;

    /**
     * Each step's length, metres. The foot leading the step moves first, so
     * the stance opens by this length before the other foot follows; the
     * open stance spans at most the legs' longest step (the trailing hip
     * extended 28 degrees and the leading one flexed 20, Perry and
     * Burnfield), less the stance the performer stands in. A turning or
     * lead-changing phrase may be in place (zero). When absent, turns and
     * lead changes stay in place and straight steps travel
     * `step.stanceShare` (a half) of that stance's length; from one planted
     * foot, the other lifted, which stands no length, of the performer's own
     * fighting stance (`AutoMovieMotionHumanGuard.take`, the key
     * `guard.stance.length`).
     */
    length?: number;

    /**
     * Heading change about world +Y, degrees across the phrase. Positive turns
     * toward the performer's left. Minus 90 to 90 degrees per step. Zero when
     * absent.
     */
    turn?: number;

    /** Lead to finish with on the last step. The current lead when absent. */
    lead?: AutoMovieHumanSide;

    /**
     * Sporting guard carried through the phrase. Boxing is closer to the face.
     * Kickboxing uses the existing, more open guard. Absent uses the existing
     * guard.
     */
    guard?: IAutoMovieMotionHumanGuard.Style;

    /**
     * How it is performed (`IAutoMovieMotionManner`): its pace, variation and
     * consistency only, since its contacts and outcome time it otherwise;
     * neutral when absent.
     */
    manner?: Pick<IAutoMovieMotionManner, "pace" | "variation" | "consistency">;
  }

  /**
   * A stride over a low obstacle, such as a kerb or a hurdle.
   *
   * Every sole point clears the top by 0.1 m, a margin that does not grow with
   * height (Patla and Rietdyk 1993, Gait Posture 1:45). Climb or vault an
   * obstacle higher than 0.55 of the hip height instead.
   *
   * @template Instant The instants the phases name.
   */
  export interface IOver<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The four instants of the two swings. */
    times: IOverAt<Instant>;

    /**
     * Metres the root advances along its entered heading. Translate both
     * entered foot placements by this distance on the landing surface.
     * Refuse a stance that cannot be reached or does not clear the obstacle.
     * @exclusiveMinimum 0
     */
    advance: number;

    /**
     * Authored seconds for operation-derived lengths. Omit when the phase
     * clock supplies every span. An obstacle alone gives no walking rhythm.
     */
    timing?: IOverTiming;

    /**
     * The obstacle prop's subject, ahead along the heading; its contacts
     * declare its near edge, height and depth.
     */
    obstacle: string;

    /** The leading foot; the right when absent. */
    lead?: AutoMovieHumanSide;

    /**
     * The level surface beyond the obstacle both feet land on, such as a
     * bathtub's floor inside its rim. The starting floor's height when absent.
     */
    onto?: IAutoMovieMotionHumanCrossing.ISurface;
  }

  /** The five durations in seconds between entry, the four foot events and exit. */
  export interface IOverTiming {
    /**
     * Entry to lead toe-off.
     * @exclusiveMinimum 0
     */
    prepare: number;

    /**
     * Lead toe-off to lead contact.
     * @exclusiveMinimum 0
     */
    leadSwing: number;

    /**
     * Lead contact to trail toe-off.
     * @exclusiveMinimum 0
     */
    transfer: number;

    /**
     * Trail toe-off to trail contact.
     * @exclusiveMinimum 0
     */
    trailSwing: number;

    /**
     * Trail contact to exit.
     * @exclusiveMinimum 0
     */
    settle: number;
  }

  /**
   * The instants of a stride over an obstacle.
   *
   * @template Instant The instants the phases name.
   */
  export interface IOverAt<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The lead foot leaves the floor. */
    leadToeOff: Instant;

    /** The lead foot lands beyond the obstacle. */
    leadContact: Instant;

    /** The trail foot leaves the floor. */
    trailToeOff: Instant;

    /** The trail foot lands. */
    trailContact: Instant;
  }

  /**
   * One foot crossed behind the other.
   *
   * @template Instant The instants the phases name.
   */
  export interface ICross<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The weight starts to shift over the other foot. */
    start: Instant;

    /** The stepping foot leaves, the weight over the other one. */
    leave: Instant;

    /** The foot lands across. */
    time: Instant;

    /** The stepping foot. */
    side: AutoMovieHumanSide;

    /**
     * Metres the foot crosses past the other foot's line, positive.
     * @exclusiveMinimum 0
     */
    by: number;
  }

  /**
   * Walking with a partner at the offset kept since the start.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFollowPartner<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IPartnerSteps {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The following starts; the offset to the partner's root is read here. */
    start: Instant;

    /** The following ends. */
    end: Instant;
  }

  /**
   * A lunge onto the leading foot.
   *
   * @template Instant The instants the phases name.
   */
  export interface ILunge<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The leading foot. */
    side: AutoMovieHumanSide;

    /**
     * Metres the leading foot lands ahead of where it left, positive.
     * @exclusiveMinimum 0
     */
    travel: number;

    /** The leading foot leaves. */
    start: Instant;

    /** The leading foot lands. */
    time: Instant;

    /** Departure of the return step. Defaults to landing when a return is requested. */
    recover?: Instant;

    /** Both feet are back. The lunge holds to the act's end when absent. */
    back?: Instant;
  }

  /**
   * How a locomotion travels:
   *
   * - `walk`, `run`: forward;
   * - `crouch`: forward with the knees kept bent;
   * - `shuffle`: sideways without crossing the feet;
   * - `backpedal`: backward;
   * - `hop`: on one foot;
   * - `skip`: stepping and hopping in turn;
   * - `gallop`: one foot always ahead;
   * - `prone`: face down on the forearms.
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

  /** A locomotion before it is placed on a clock. */
  export interface IMeasureLocomote {
    /** How the body travels. */
    mode: LocomoteMode;

    /**
     * Ground points passed after the entry, world metres. A point behind the
     * body reverses it. In place when absent.
     */
    path?: readonly IAutoMovieVector3[];

    /** A straight line from the entry instead of a path; none when absent. */
    straight?: IStraight;

    /**
     * The walkable floor the path keeps to, going round its gaps and solids. The
     * level floor without gaps when absent.
     */
    within?: IAutoMovieMotionHumanWalkableFloor;

    /**
     * Cycles performed in place, at least 1; read only without a path or a
     * straight line. One when absent.
     *
     * @minimum 1
     */
    cycles?: number;

    /**
     * Metres per second, positive, or a walk's pace; the mode's comfortable
     * speed when absent.
     *
     * @exclusiveMinimum 0
     */
    speed?: number | IAutoMovieMotionHumanGait.WalkPace;

    /**
     * The step's scale at the same speed, in [0.6, 1.3]; 1 when absent.
     * @minimum 0.6
     * @maximum 1.3
     */
    stride?: number;

    /**
     * The arms' swing scale, in [0, 2]; 1 when absent.
     * @minimum 0
     * @maximum 2
     */
    armSwing?: number;

    /**
     * Degrees the elbows are held out from the body, in [0, 30]; 0 when absent.
     * @minimum 0
     * @maximum 30
     */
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
    entry?: "rest" | "moving";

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

    /**
     * A partner whose steps this walk keeps, as walkers holding hands fall into
     * step (Zivotofsky and Hausdorff 2007): each step lifts and lands when the
     * partner's does. Without a `path`, the walk also keeps its entered place
     * beside the partner, and stands while the partner stands. The walk's own
     * step times when absent.
     */
    entrain?: IPartnerSteps;
  }

  /** A straight line travelled from where the body is entered. */
  export interface IStraight {
    /**
     * Degrees from the entered heading toward the performer's left; 180 is
     * backward.
     */
    azimuth: number;

    /**
     * Metres travelled; as far as the speed carries the body by the window's end
     * when absent.
     *
     * @exclusiveMinimum 0
     */
    distance?: number;
  }

  /** The partner whose steps a walk keeps. */
  export interface IPartnerSteps {
    /** The partner's subject. */
    partner: string;

    /** The anchor of the partner's walk; the one under way when absent. */
    anchor?: string;
  }

  /**
   * A locomotion on an act's clock.
   *
   * @template Instant The instants the phases name.
   */
  export interface ILocomote<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IMeasureLocomote {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The first foot leaves. */
    start: Instant;

    /** The last foot has landed. */
    end: Instant;
  }

  /**
   * A two-sole stance sliding on one incline under gravity and friction.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISlip<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The soles start to slip, with the velocity the body is entered with. */
    start: Instant;

    /** The slide is over. */
    end: Instant;

    /** The plane, with its origin on the ground and local +Y up from it. */
    plane: IAutoMovieRigidTransform;

    /** Both soles' friction coefficient, below the plane's grade. */
    friction: number;
  }

  /**
   * A step onto a support that moves, or off one.
   *
   * @template Instant The instants the phases name.
   */
  export interface IBoard<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** Where each foot lands, read live: on a carrier, a dock or the floor. */
    onto: IAutoMovieMotionHumanBase.IFootTargets;

    /** The foot that steps first; the nearer one when absent. */
    lead?: AutoMovieHumanSide;

    /** The leading foot leaves. */
    start: Instant;

    /** The leading foot lands. */
    time: Instant;

    /** The trailing foot leaves; halfway between the two landings when absent. */
    leave?: Instant;

    /** The trailing foot lands. */
    end: Instant;

    /** Grips taken before `start` and held to `end`; none when absent. */
    hands?: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite>
    >;
  }
}
