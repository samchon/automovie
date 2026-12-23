import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingCourse,
  IAutoMovieStagingCourseRate,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Lay a way in space before time runs along it. */
export namespace AutoMovieKinematicsPathLaying {
  /** What is asked. */
  export interface IProps {
    /** The way. */
    readonly way: IWay;

    /**
     * Points that it has to pass with a distance, in order, such as those that a
     * search for a free way has found.
     */
    readonly around: readonly IAround[];

    /** Tolerance of places and attitudes. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** What the way is made from. */
  export type IWay = ICourse | IFree;

  /** A declared course. */
  export interface ICourse {
    /** The variant. */
    readonly type: "course";

    /** The course. A coordinate at a rate has no way in space and is refused. */
    readonly course: Exclude<IAutoMovieStagingCourse, IAutoMovieStagingCourseRate>;

    /** The frame that follows it as it is at the begin, in the course's frame. */
    readonly start: IEnd;

    /**
     * The second of each point after the begin, in the order of the course, or
     * `null` when none is stated. It gives a stated speed at a point and a keyed
     * attitude their meaning. When time passes a point is decided by its timing.
     */
    readonly seconds: Float64Array | null;

    /** Surface that it lies on, in the course's frame, or `null`. */
    readonly surface: IAutoMovieRigSurface | null;

    /** Heights that it follows, or `null` when its own rise decides. */
    readonly heights: IAutoMovieEnvironmentGroundGeometry | null;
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

  /** A point that is passed at a distance. */
  export interface IAround {
    /** The point, metres. */
    readonly point: IAutoMovieVector3;

    /** Metres by which the way may round it. */
    readonly round: number;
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
   * carries it. Direction, bend and attitude are continuous from begin to end,
   * except at a declared corner. It begins with the direction and the bend that
   * are there, so that a new way continues a motion instead of kinking it. A way
   * for a free end is the shortest smooth one that keeps its straight pieces.
   *
   * A bank that balances weight and turning depends on the speed. It is returned
   * upright here and is added when time runs along the way.
   *
   * Neighbours at one place are one point of the way, which has two moments. It
   * refuses them when they do not state both, a surface on which no way joins two places,
   * and a first direction that the first point forbids. The cost grows with the
   * points and the pieces.
   */
  export function lay(props: IProps): IAutoMovieStagingResult<ILaid> {
    // @todo Join points, pieces and surface places into curves with continuous
    // bend, measure their length and keep the attitude beside them. Every path
    // and every way of a free end between two contacts is laid here.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsPathLaying.lay", props);
  }
}
