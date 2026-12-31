import type {
  AutoMovieResolvedNumbers,
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingCourse,
  IAutoMovieStagingCourseRate,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import type { AutoMoviePhysicsCordMechanics } from "@automovie/physics";

import { admitLinkWindow } from "../internal/path-laying/admitLinkWindow";
import { layWay } from "../internal/path-laying/layWay";

/** Lay a way in space before time runs along it. */
export namespace AutoMovieKinematicsPathLaying {
  /** What is asked. */
  export interface IProps {
    /** The way. */
    readonly way: IWay;

    /** Tolerance of places and attitudes. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** What the way is made from. */
  export type IWay = ICourse | IFree;

  /** A declared course. */
  export interface ICourse {
    /** The variant. */
    readonly type: "course";

    /** The course. A coordinate at a rate has no way in space. */
    readonly course: AutoMovieResolvedNumbers<
      Exclude<IAutoMovieStagingCourse, IAutoMovieStagingCourseRate>
    >;

    /** The frame that follows it as it is at the begin, in the course's frame. */
    readonly start: IEnd;

    /**
     * How many points of the declared course lie before those of `course`, because the
     * way begins at them. A finding names a point by its number in the declared course.
     *
     * @default 0
     */
    readonly skipped?: number;

    /**
     * The second of each point after the begin, in the order of the course, or
     * `null` when none is stated. It gives a stated speed at a point and a keyed
     * attitude their meaning. When time passes a point is decided by its timing. Two
     * equal places in a row are a stand between their seconds.
     */
    readonly seconds: Float64Array | null;

    /**
     * Minimum span in seconds of a timed point course. The frame stays at its last
     * place for the remaining time. Absent, the last point ends the course.
     *
     * @exclusiveMinimum 0
     */
    readonly duration?: number;

    /**
     * For a timed point course, use absolute seconds for points, attitude keys and
     * resulting parameters. Absent, the parameter is a share from zero to one.
     */
    readonly clock?: IAutoMovieMotionInterval;

    /** Surface that it lies on, in the course's frame, or `null`. */
    readonly surface: IAutoMovieRigSurface | null;

    /**
     * The solid that `surface` names, in the course's frame. Without it a
     * surface that is a solid is taken for the plane of its site.
     */
    readonly solid?: IAutoMovieRigSolid | null;

    /**
     * The second of each attitude key after the begin. Without these seconds a key
     * lies at the point that names the same moment. Unmatched keys lie evenly between
     * their neighbours.
     */
    readonly keys?: Float64Array | null;

    /**
     * Point index or endpoint sharing each attitude key's resolved moment, or
     * `null` for an unmatched key. Used only without key seconds. Absent, point
     * and key references are matched as written.
     */
    readonly keyPoints?: readonly (number | "begin" | "end" | null)[];

    /** Heights that it follows, or `null` when its own rise decides. */
    readonly heights: IHeights | null;
  }

  /** The grounds under a way, as a body of some length feels them. */
  export interface IHeights {
    /**
     * The grounds, such as a road beside a field. Where two of them lie over each other,
     * the earlier one is met. The list can be empty beside `decks`.
     */
    readonly grounds: readonly IAutoMovieEnvironmentGroundGeometry[];

    /** Hanging decks, which are met after the grounds. Absent, none. */
    readonly decks?: readonly IDeck[];

    /**
     * Metres along the way on which the body stands, between its outermost contacts. It
     * bridges a form of the ground that is shorter.
     *
     * @exclusiveMinimum 0
     */
    readonly span: number;
  }

  /**
   * A cord between two still holds that the body on the way loads alone, such as a rope bridge. The way
   * meets it as it hangs at rest while the whole body stands on one point there.
   */
  export interface IDeck {
    /** Id of the body, for the findings. */
    readonly id: string;

    /** The cord in the world with what lies on it, as Physics asks for it. */
    readonly cord: AutoMoviePhysicsCordMechanics.ISpanProps;

    /**
     * Metres across it on which something can stand.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /** Kilograms of the body on the way, or `null` where they are not known. */
    readonly mass: number | null;
  }

  /** The way of a free end from one place to another. */
  export interface IFree {
    /** The variant. */
    readonly type: "free";

    /** Where it leaves. */
    readonly from: IEnd;

    /** Where it arrives. */
    readonly to: IEnd;

    /** Seconds from one to the other, or `null` when they are not known. */
    readonly seconds: number | null;

    /** Direction and distance by which it first leaves straight, or `null`. */
    readonly leaves: IClear | null;

    /** Direction and distance by which it last arrives straight, or `null`. */
    readonly arrives: IClear | null;
  }

  /** The state at one end of a way. */
  export interface IEnd {
    /** Place and attitude. */
    readonly at: IAutoMovieRigidTransform;

    /** Unit direction of travel there, or `null` when it is at rest or free. */
    readonly along: IAutoMovieVector3 | null;

    /**
     * Change of that direction for each metre, or `null` for none. A way that
     * starts out of a motion takes over its bend.
     */
    readonly bend: IAutoMovieVector3 | null;

    /**
     * Metres per second there, or `null` when it is at rest or not known. A free
     * way whose seconds are known takes it over.
     */
    readonly rate: IAutoMovieVector3 | null;
  }

  /** A straight piece at an end. */
  export interface IClear {
    /** Unit direction. */
    readonly direction: IAutoMovieVector3;

    /** Metres. */
    readonly distance: number;
  }

  /** The way as curves over its own parameter from 0 to 1. */
  export interface ILaid {
    /** Place over the parameter, with continuous direction and bend. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude over the parameter, or `null` when nothing is asked of it. */
    readonly attitude: IAutoMovieStagedCurve | null;

    /**
     * Whether the parameter is already the share of the time, so that nothing is
     * eased twice. True for a free way whose seconds are known.
     */
    readonly even: boolean;

    /** Metres of the whole way. */
    readonly length: number;

    /** Metres from the begin at each knot of `place`. */
    readonly metres: Float64Array;

    /** Parameter of each declared point, in the order of the course. */
    readonly passes: Float64Array;

    /** Parameters of corners, at which a pace has to rest. */
    readonly corners: Float64Array;

    /** Greatest distance from a declared point, metres. */
    readonly farthest: number;
  }

  /**
   * Find the shape of a way without any time.
   *
   * It passes every declared point within its rounding, on the surface where one
   * carries it, and there by the shortest way. Direction, bend and attitude are
   * continuous from begin to end, except at a corner. There the way stands over a
   * stretch of its parameter while a frame that follows it turns. It begins with the
   * direction and the bend that are there, so that a new way continues a motion
   * instead of kinking it. Over a ground it keeps the height that it has at the
   * begin. A way for a free end is eased from place to place, and its straight pieces lift
   * it over what they clear.
   *
   * A bank that balances weight and turning depends on the speed. It is returned
   * upright here and is added when time runs along the way.
   *
   * Neighbours at one place are one point of the way, which has two moments.
   *
   * What contradicts itself or cannot be met is told beside the nearest way:
   *
   * - Points and keys are passed in the order of their moments. One without a moment of
   *   its own, and a piece without a length, is left out.
   * - Where two ways around are as short, the way turns to the left. This holds for a
   *   first point behind the begin, for opposite places on a ball and for half a turn
   *   between two keys.
   * - A surface that does not unroll is taken for the plane of its site, a place outside
   *   of a border is passed all the same, and the first ground goes on by its own rule where none is.
   * - A tolerance of 0 becomes that of the engine, and one that asks for too much is
   *   met as nearly as the most pieces allow.
   * - When an interval is too short to store a point spline's cubic, quadratic
   *   pieces can preserve its endpoint velocities within the distance tolerance.
   *   A warning names the possible change of bend. An unrepresentable curve
   *   gives an error and no way.
   * - A course on which nothing leads away from the begin is a way that stands: its length
   *   is 0 and all points are passed at 1.
   *
   * The cost grows with the points and the pieces, and over a ground with the length of the
   * way over that of the body.
   *
   * @param work Optional observer of this way alone, charged before each spline, reading and rest of a
   *   deck. It is not kept and changes no answer. One that throws leaves no answer.
   */
  export function lay(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<ILaid, ILaid | null> {
    return layWay(props, work);
  }

  /** Inputs for continuous link crossing admissibility (#8813). */
  export type ILinkAdmissionProps = admitLinkWindow.IProps;

  /** Three-valued continuous link crossing verdict (`"open"`, `"undecided"`, or `"refused"`). */
  export type LinkAdmissionVerdict = admitLinkWindow.Verdict;

  /** Continuous crossing admission result retaining longest certain and possible spans (#8813). */
  export type ILinkAdmissionResult = admitLinkWindow.IResult;

  /**
   * Compute continuous three-valued crossing admissibility (`"open"`, `"undecided"`, or `"refused"`)
   * inside a domain after intersecting reach/control spans and complementing proven blocked and
   * undecided bracket spans, retaining longest certain and possible spans before duration filtering (#8813).
   */
  export function admitLink(
    props: ILinkAdmissionProps,
  ): ILinkAdmissionResult {
    return admitLinkWindow(props);
  }
}
