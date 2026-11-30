import type { IAutoMovieEntity } from "../entity/IAutoMovieEntity";
import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionCourse } from "./IAutoMovieMotionCourse";
import type { IAutoMovieMotionEntityPlan } from "./IAutoMovieMotionEntityPlan";

/**
 * Data contracts of the fixture laws (`AutoMovieMotionFixture`): a running
 * escalator or moving walkway, a pumped swing, and an elevator's trips.
 *
 * A fixture stays where it is installed; its plan moves its links. Every length
 * is metres, every angle degrees and every second a film second, in the
 * fixture's frame, `+Y` up and `+Z` forward.
 */
export namespace IAutoMovieMotionFixture {
  /**
   * A conveyor fixture: an escalator's step band or a moving walkway's pallet
   * band, running at a constant rated speed, with handrails coupled to it.
   */
  export interface IConveyorProps<Link extends string = string> {
    /** The fixture's entity. */
    entity: IAutoMovieEntity<Link>;

    /** Its world placement. */
    placement: IAutoMovieRigidTransform;

    /** What it is, which sets the rated speed's bound. */
    kind: "escalator" | "walkway";

    /**
     * The band's closed path in the fixture's frame through the treads' top
     * centres, in the running direction `up` (or `forward`) runs: station 0 at
     * the lower (or near) comb, the working run first and the return run after
     * it. Round a transition curve by its arc's vertices.
     */
    path: IAutoMovieVector3[];

    /**
     * The prismatic link that carries the working run's straight as one rigid
     * frame, its axis along the incline (or the walkway): its value is the
     * band's travel.
     */
    band: Link;

    /** The inclination of the working run, degrees from level; nonnegative. */
    incline: number;

    /** The step or pallet pitch along the band, metres; positive. */
    pitch: number;

    /** The rated band speed, metres per second; positive. */
    speed: number;

    /** Whether the band runs the path's way (`1`) or against it (`-1`). */
    direction: 1 | -1;

    /**
     * The film second at which each station holds the tread named by it; the
     * band runs before and after it alike.
     */
    epoch: number;

    /** The handrails; none when absent. */
    rails?: IRail[];
  }

  /**
   * A handrail: the moving rail above the tread under it, at the band's speed
   * as EN 115-1 couples them.
   */
  export interface IRail {
    /** Its name, unique among the rails. */
    name: string;

    /**
     * Its centre's lateral offset from the band's centreline, metres, `+X`
     * left.
     */
    offset: number;

    /** Its height above the tread's top centre, metres. */
    height: number;
  }

  /** A running conveyor. */
  export interface IConveyor<Link extends string = string> {
    /** Marks the planned result, as against a refusal. */
    success: true;

    /** The fixture's plan: the band link's travel and the `tread` cycle. */
    plan: IAutoMovieMotionEntityPlan<Link>;

    /**
     * The level tread that holds a station at the epoch, at a film second.
     *
     * @param station Metres along the path from its first vertex at the epoch.
     * @param seconds Film seconds.
     * @returns The tread's top centre frame, world metres, level.
     */
    tread(station: number, seconds: number): IAutoMovieRigidTransform;

    /**
     * A handrail's point above the tread that holds a station at the epoch, at
     * a film second.
     *
     * @param rail The rail's name.
     * @param station Metres along the path at the epoch.
     * @param seconds Film seconds.
     * @returns The rail's frame, world metres, level.
     * @throws {Error} For a rail the conveyor lacks.
     */
    rail(
      rail: string,
      station: number,
      seconds: number,
    ): IAutoMovieRigidTransform;
  }

  /**
   * A playground swing pumped by its rider: half swings between turning points,
   * each pumped one widening its amplitude by a fixed increment (Wirkus, Rand
   * and Ruina, How to pump a swing, College Math. J. 29:266, 1998).
   */
  export interface ISwingProps<Link extends string = string> {
    /** The swing frame's entity. */
    entity: IAutoMovieEntity<Link>;

    /** Its world placement. */
    placement: IAutoMovieRigidTransform;

    /**
     * The revolute link the seat hangs on: its value is the swing angle,
     * positive toward the frame's `+Z`.
     */
    hanger: Link;

    /** Pivot to the seated centre of mass, metres; positive. */
    length: number;

    /** The swing angle at the first turning point, degrees, in `(−60, 60)`. */
    start: number;

    /** The film second of the first turning point. */
    epoch: number;

    /** Half swings after it; a nonnegative integer. */
    halves: number;

    /** The first half swings pumped; at most `halves`. */
    pumps: number;

    /** The amplitude each pumped half swing adds, degrees, in `[0, 15)`. */
    increment: number;
  }

  /** An elevator: a car on a hoistway and its doors, driven by trips. */
  export interface IElevatorProps<Link extends string = string> {
    /** The elevator's entity. */
    entity: IAutoMovieEntity<Link>;

    /** Its world placement. */
    placement: IAutoMovieRigidTransform;

    /** The car's prismatic link along `+Y`: its value is the car's height. */
    car: Link;

    /** The car's height at each landing, metres, in landing order. */
    landings: number[];

    /** The landing the car stands at, its doors shut, before the first trip. */
    landing: number;

    /**
     * The car's ride: the rated speed, acceleration and jerk its seven-segment
     * S-curve is capped by (Biagiotti and Melchiorri 2008, section 3.4).
     */
    rated: IRated;

    /** The doors; none when absent. */
    doors?: IDoor<Link>[];

    /** Seconds the doors take to open or to shut; positive. */
    doorTime: number;

    /** The trips, in film-second order. */
    trips: ITrip[];
  }

  /** An elevator car's rated limits. */
  export interface IRated {
    /** Metres per second; positive. */
    speed: number;

    /** Metres per second squared; positive. */
    acceleration: number;

    /** Metres per second cubed; positive. */
    jerk: number;
  }

  /** An elevator door. */
  export interface IDoor<Link extends string = string> {
    /** The door's prismatic or revolute link. */
    link: Link;

    /** Its value open; 0 is shut. */
    open: number;
  }

  /**
   * One trip: at `start` the doors shut, the car rides to `to` and the doors
   * open there, staying open until the next trip.
   */
  export interface ITrip {
    /** The landing ridden to, an index into `landings`. */
    to: number;

    /**
     * The film second the doors begin to shut; no earlier than the previous
     * trip's doors are fully open.
     */
    start: number;
  }

  /** A fixture's plan. */
  export interface ISuccess<Link extends string = string> {
    /** Marks the planned result, as against a refusal. */
    success: true;

    /** The plan. */
    plan: IAutoMovieMotionEntityPlan<Link>;
  }

  /** Why a fixture cannot run as authored; the course's failure's fields. */
  export type IFailure = IAutoMovieMotionCourse.IFailure;
}
