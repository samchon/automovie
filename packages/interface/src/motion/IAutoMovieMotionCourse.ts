import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieSpeedProfile } from "./IAutoMovieSpeedProfile";

/**
 * The path a moving entity follows and how fast it goes along it, for any
 * entity: a car, a cart, a boat, a ridden or led animal, a crane's trolley.
 *
 * A course of legs (`ICourse`) is what an author writes: straight legs,
 * circular turns and clothoids, each optionally climbing at a constant grade or
 * driven in reverse, with speed marks and pauses. A timed course (`ITimed`)
 * passes through points at stated seconds instead. The engine's
 * `AutoMovieEngineMotionCourse` plans either into the same `IPlan`.
 *
 * Headings are degrees about `+Y`: 0 faces `+Z` and a positive heading turns
 * toward `+X`, the left of someone facing `+Z`, so a positive turn is a left
 * turn. Curvature is signed in one over metres, positive where the path bends
 * to the left of the way the entity travels.
 *
 * Curvature is continuous across a clothoid leg, which runs it linearly from
 * the curvature the previous leg ends at to its own. A course's `transition`
 * inserts such easements at every other join where curvature steps, so a
 * steering wheel, a fork or a rider's lean read from the curvature never jumps.
 * An easement's `easement` shape chooses how: a clothoid runs the curvature
 * linearly, so its rate steps at the easement's ends, and a Bloss transition
 * runs it on the cubic `3t² − 2t³` of the easement's share `t`, so its rate is
 * continuous too, rising from 0 and back to 0, as a two-wheeler's lean and
 * countersteer need. The legs' discriminant stays `kind`, as the archetype
 * course this contract came from wrote it.
 */
export namespace IAutoMovieMotionCourse {
  /** One leg of a course. */
  export type Leg =
    | IAutoMovieMotionCourse.IStraight
    | IAutoMovieMotionCourse.ITurn
    | IAutoMovieMotionCourse.IClothoid;

  /**
   * What every leg may carry beside its shape: a grade, a reversed drive and a
   * pause at its end.
   */
  export interface ILegBase {
    /**
     * Metres gained over the leg, negative for a descent; the grade, rise over
     * horizontal run, is constant along the leg, so the root climbs and pitches
     * with it. Absent, the leg is level.
     */
    rise?: number;

    /**
     * Whether the entity goes backward along the leg, its facing kept: a car
     * backing out. Absent, it goes forward.
     */
    reverse?: boolean;

    /**
     * Seconds the entity stands still at the leg's end before it moves on,
     * positive, allowed only where the leg's speed mark is 0 and another leg
     * follows. Absent, it moves on at once.
     */
    pause?: number;
  }

  /** A straight leg. */
  export interface IStraight extends ILegBase {
    /** The discriminator. */
    kind: "straight";

    /** Its horizontal length, metres, positive. */
    length: number;
  }

  /** A circular turn. */
  export interface ITurn extends ILegBase {
    /** The discriminator. */
    kind: "turn";

    /** The radius of the path seen from above, metres, positive. */
    radius: number;

    /** The change of the heading, degrees, nonzero: positive to the left. */
    angle: number;
  }

  /**
   * A clothoid (Euler spiral): curvature linear in distance, from the curvature
   * the previous leg ends at (0 for a first leg) to `curvature` at its end. It
   * eases a straight into a turn, a turn out to a straight, or one turn into
   * another, the transition curve of road and rail alignment. With `easement:
   * "bloss"` the curvature runs on Bloss's cubic between the same ends instead
   * (`Easement`).
   */
  export interface IClothoid extends ILegBase {
    /** The discriminator. */
    kind: "clothoid";

    /** Its horizontal length, metres, positive. */
    length: number;

    /**
     * The curvature at its end, one over metres, signed to the left of the way
     * the entity travels.
     */
    curvature: number;

    /** How the curvature runs along it; `clothoid`, linear, when absent. */
    easement?: IAutoMovieMotionCourse.Easement;
  }

  /**
   * How an easement runs its curvature from `κa` to `κb` over its length `L`,
   * at the share `t = s / L` of it.
   *
   * - `clothoid`: linearly, `κa + (κb − κa) t`, the Euler spiral of road and rail
   *   alignment; its curvature rate steps at both ends.
   * - `bloss`: on the cubic `κa + (κb − κa)(3t² − 2t³)`, Bloss's 1936 railway
   *   transition, whose offset from the tangent is a parabola of the fifth
   *   degree (Autodesk Civil 3D, About Transition Definitions,
   *   https://help.autodesk.com/cloudhelp/2024/ENG/Civil3D-UserGuide/files/GUID-DD7C0EA1-8465-45BA-9A39-FC05106FD822.htm;
   *   AREMA, spiral forms by their curvature derivative,
   *   https://arema.org/files/comm/c17/Milwaukee_22.PDF): its curvature rate is
   *   0 at both ends and continuous, its heading is closed form and its total
   *   turn equals the clothoid's, `(κa + κb) L / 2`.
   */
  export type Easement = "clothoid" | "bloss";

  /** A course of legs: where it starts, its legs and its speeds. */
  export interface ICourse {
    /**
     * The discriminator, which an author may leave out: a course of legs, told
     * from a plan (`IPlan.kind`) by it.
     */
    kind?: "course";

    /** Where the root starts, metres on the floor, and its heading, degrees. */
    start: IAutoMovieMotionCourse.ICourseStart;

    /** The legs in order, at least one. */
    legs: readonly IAutoMovieMotionCourse.Leg[];

    /**
     * The cruising speed, metres per second, positive: the top speed of a
     * course without speed marks, and of a leg between two stops.
     */
    cruise: number;

    /**
     * The acceleration, metres per second squared, positive; absent for a
     * course that never speeds up, and refused as missing when it does.
     */
    acceleration?: number;

    /**
     * The braking, metres per second squared, positive; absent for a course
     * that never slows, and refused as missing when it does.
     */
    deceleration?: number;

    /**
     * The speed at each leg's end, metres per second, at least 0 (0 for a
     * stop), one per leg; the last is the end speed. Absent, the course is
     * driven at its cruising speed from `startSpeed` to `endSpeed`.
     */
    speeds?: readonly number[];

    /**
     * The speed at the start, metres per second, at least 0: above 0 for an
     * entity already moving when the scene begins. Absent, 0.
     */
    startSpeed?: number;

    /**
     * The speed at the end of a course without speed marks, metres per second,
     * at least 0. Absent, 0.
     */
    endSpeed?: number;

    /**
     * The film second the course begins; before it the entity holds at its
     * start. Absent, 0.
     */
    at?: number;

    /**
     * The length of the clothoid inserted at every join where curvature steps,
     * horizontal metres, positive. Half of it is taken from the end of the leg
     * before the join and half from the start of the leg after, so every leg
     * keeps its length and the course its total heading change; a leg must be
     * at least as long as the halves taken from it. Absent, curvature steps at
     * such joins, as a course planned before clothoids did.
     */
    transition?: number;

    /**
     * How the easements `transition` inserts run their curvature; `clothoid`,
     * linear, when absent, so a course written before the choice plans to the
     * same states.
     */
    easement?: IAutoMovieMotionCourse.Easement;

    /**
     * The greatest jerk, metres per second cubed, positive. Each change of
     * acceleration then ramps linearly over the window `τ = Δa / jerk`, `Δa`
     * the course's greatest step of acceleration: the speed profile's distance
     * is averaged over the trailing `τ`, the moving-average FIR filter of
     * jerk-limited trajectory generation (Besset and Béarée, Control
     * Engineering Practice 66:169-180, 2017), which keeps every distance, so
     * acceleration is continuous and the entity comes to rest `τ` later. The
     * course must start and end at rest, and every pause must last at least
     * `τ`. Absent, acceleration steps between the profile's phases.
     */
    jerk?: number;
  }

  /** Where a course starts: its root on the floor and its heading. */
  export interface ICourseStart {
    /** X, metres. */
    x: number;

    /** Z, metres. */
    z: number;

    /** The heading, degrees. */
    heading: number;
  }

  /** One sample of a timed course: where the root is at a film second. */
  export interface ISample {
    /** The film second. */
    seconds: number;

    /** The root's X, metres. */
    x: number;

    /** The root's height, metres; 0 when absent. */
    y?: number;

    /** The root's Z, metres. */
    z: number;
  }

  /**
   * A course timed by samples: the entity passes through each sample's point at
   * its second, on a monotone-limited cubic Hermite path.
   */
  export interface ITimed {
    /** The discriminator. */
    kind: "timed";

    /** The samples, at least two, their seconds strictly increasing. */
    samples: readonly IAutoMovieMotionCourse.ISample[];
  }

  /** The state of an entity on its course at a second. */
  export interface IState {
    /** Distance travelled along the path, metres. */
    distance: number;

    /** Speed along the path, metres per second. */
    speed: number;

    /**
     * The rate of speed along the path, metres per second squared, negative
     * while slowing; 0 before the course begins and after it ends.
     */
    acceleration: number;

    /**
     * The rate of `acceleration`, metres per second cubed: 0 on a course
     * without a jerk cap, whose acceleration is constant within each phase of
     * its profile, and `Δa / τ` on each ramp of a jerk-capped one; a timed
     * course reads it from its cubic path. 0 before the course begins and after
     * it ends.
     */
    jerk: number;

    /**
     * Distance travelled forward less distance travelled in reverse, metres:
     * what a road wheel rolls, as `distance` is what the path covers.
     */
    progress: number;

    /**
     * The path's grade where the entity is, rise over horizontal run, positive
     * where the path climbs in the direction of travel.
     */
    grade: number;

    /**
     * The path's signed curvature seen from above, one over metres: positive
     * where it bends to the left of the way the entity travels, zero on a
     * straight leg.
     */
    curvature: number;

    /**
     * The curvature's rate along the path, one over metres squared per metre of
     * `distance`: zero on straights and turns, constant on a clothoid,
     * quadratic and continuous on a Bloss easement, so `curvatureRate * speed`
     * is the curvature's rate in time. A timed course reads it from its cubic
     * path.
     */
    curvatureRate: number;

    /**
     * The rate of `curvatureRate` along the path, one over metres cubed per
     * metre of `distance`: zero on straights, turns and clothoids, and linear
     * on a Bloss easement, `6 Δκ (1 − 2t) / L²` at its share `t` of its length
     * `L`; a timed course reads it from its cubic path. The curvature's second
     * derivative in time is `curvatureSecond v² + curvatureRate a`, which a
     * leaning vehicle's roll acceleration reads in closed form.
     */
    curvatureSecond: number;

    /** Whether the entity travels backward, facing against its motion. */
    reverse: boolean;

    /**
     * The root's placement in the world: on the path, facing the way the entity
     * faces, pitched with the grade.
     */
    placement: IAutoMovieTransform;
  }

  /**
   * A stretch of a planned path where it bends: its least radius and the
   * fastest it is taken, with the course fields a refusal names.
   */
  export interface IBend {
    /**
     * The course field a refusal of the radius names: `course.legs[k].radius`
     * (`course.legs[k].curvature` for a clothoid), or `samples[i]` for a timed
     * course.
     */
    radiusField: string;

    /**
     * The course field a refusal of the speed names: the mark or rate that sets
     * the leg's top speed, `course.cruise` without marks, or `samples[i]`.
     */
    speedField: string;

    /** The least radius of the path seen from above, metres. */
    radius: number;

    /** The fastest the bend is taken, metres per second. */
    speed: number;

    /**
     * The film second the bend begins, or for a timed course the second its
     * radius or its balance is worst.
     */
    seconds: number;
  }

  /** One leg of a planned course: where it lies and the fastest it is taken. */
  export interface ILegSpan {
    /** The distance along the path where the leg begins, metres. */
    from: number;

    /** The leg's length along the path, its grade included, metres. */
    span: number;

    /** The greatest speed reached on the leg, metres per second. */
    fastest: number;
  }

  /**
   * A point where the path's curvature jumps: a join of a course of legs
   * without a transition, or a knot of a timed course where its cubic pieces
   * meet with different curvature. A steering angle read from the curvature
   * steps there.
   */
  export interface IStep {
    /** The course field to change: `course.legs[k]` or `samples[i]`. */
    field: string;

    /** The distance along the path, metres. */
    distance: number;

    /** The film second the entity passes it. */
    seconds: number;

    /** The curvature before it, one over metres. */
    before: number;

    /** The curvature after it, one over metres. */
    after: number;

    /** The speed there, metres per second. */
    speed: number;
  }

  /**
   * An easement of the path, explicit or inserted by `transition`, clothoid or
   * Bloss, and the fastest its curvature turns in time.
   */
  export interface IEasement {
    /** The course field that sets it: `course.legs[k]` or `course.transition`. */
    field: string;

    /** The distance along the path where it begins, metres. */
    from: number;

    /** Its length along the path, metres. */
    span: number;

    /**
     * Its greatest curvature rate along the path, one over metres squared,
     * signed: a clothoid's constant rate, or a Bloss easement's at its middle,
     * 1.5 times the mean.
     */
    curvatureRate: number;

    /** The greatest speed on it, metres per second. */
    fastest: number;
  }

  /** A named instant of a plan. */
  export interface IPlanInstant {
    /** The instant's second on the course's clock. */
    seconds: number;

    /** The instant's name, such as `depart`, `cruise` or `stop<k>`. */
    label: string;
  }

  /** A course made ready to sample. */
  export interface IPlan {
    /** The discriminator: a planned course, told from an unplanned one. */
    kind: "plan";

    /** The course, of legs or timed. */
    course: IAutoMovieMotionCourse.ICourse | IAutoMovieMotionCourse.ITimed;

    /** The path's length, metres. */
    length: number;

    /** The film second the course ends. */
    duration: number;

    /** The greatest speed reached, metres per second. */
    peak: number;

    /**
     * Named instants in time order: `depart` where the course begins and `stop`
     * where it ends; without speed marks, `cruise` when the cruising speed is
     * reached and held and `brake` when the final braking starts; with speed
     * marks, `leg<k>Start` where the k-th leg from 1 begins after the first,
     * and `stop<k>` and `depart<k>` where the entity stops at the end of the
     * k-th leg and moves on; `turn<k>Start` and `turn<k>End` for the k-th leg
     * when it is a turn.
     */
    instants: readonly IAutoMovieMotionCourse.IPlanInstant[];

    /** Where the path bends, for the entities' limits. */
    bends: readonly IAutoMovieMotionCourse.IBend[];

    /** Each leg's stretch of the path; none for a timed course. */
    legSpans: readonly IAutoMovieMotionCourse.ILegSpan[];

    /** Where the curvature jumps, in path order. */
    steps: readonly IAutoMovieMotionCourse.IStep[];

    /** The clothoid stretches, in path order; none for a timed course. */
    easements: readonly IAutoMovieMotionCourse.IEasement[];

    /**
     * Film seconds, strictly increasing from the course's start to its end,
     * between which the state is a smooth function of time: for a course of
     * legs, every change of the speed profile's phase and every join of the
     * laid rows (legs, easements, curvature steps), each also shifted by the
     * jerk cap's window on a jerk-capped course; for a timed course, each
     * sample interval cut into equal pieces. A reader integrating along the
     * course, such as a wheel's rolled length, applies a fixed quadrature on
     * each interval. The first is the course's start second.
     */
    knots: readonly number[];

    /**
     * The progress along the path in time of a course of legs, which a cycle
     * reads (`IAutoMovieMotionCycle.IDistance`); null for a timed course and
     * for a jerk-capped one, whose acceleration is no longer constant between
     * the profile's phases.
     */
    profile: IAutoMovieSpeedProfile.IProfile | null;

    /**
     * The film second at which a distance along the path is first reached; a
     * distance before the start gives the start and one past the end the end.
     */
    when: (distance: number) => number;

    /**
     * The state at a second; before the course begins it is the start and after
     * it ends the end.
     */
    at: (seconds: number) => IAutoMovieMotionCourse.IState;
  }

  /**
   * The result of planning a course: the plan, or the first defect found, in
   * the fields an author changes.
   */
  export type IResult =
    | IAutoMovieMotionCourse.ISuccess
    | IAutoMovieMotionCourse.IFailure;

  /** A course planned. */
  export interface ISuccess {
    /** The discriminator. */
    success: true;

    /** The plan. */
    plan: IAutoMovieMotionCourse.IPlan;
  }

  /** A course refused. */
  export interface IFailure {
    /** The discriminator. */
    success: false;

    /** The field at fault, such as `course.legs[2].radius` or `samples[3]`. */
    axis: string;

    /** The value found there. */
    value: unknown;

    /** The values the field may take, or null when none can be stated. */
    feasible: IAutoMovieMotionCourse.IRange | null;

    /** Why the value is refused. */
    reason: string;

    /** What the author can change. */
    fix: string;
  }

  /** A range of values a refused field may take. */
  export interface IRange {
    /** The discriminator. */
    type: "range";

    /** The least value, or null for none. */
    minimum: number | null;

    /** The greatest value, or null for none. */
    maximum: number | null;

    /** The unit, such as `m` or `m/s`. */
    unit: string;
  }
}
