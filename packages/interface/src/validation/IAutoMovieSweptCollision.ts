import type { IAutoMovieCollisionError } from "../errors/IAutoMovieCollisionError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigSolid } from "../rig/IAutoMovieRigSolid";

/** A continuous query over two rigid bodies of any shape with explicitly supplied motion. */
export namespace IAutoMovieSweptCollision {
  /**
   * One rigid body that slides and turns evenly over the interval.
   *
   * Its frame stands at the point about which it turns: the axle of a wheel, the hinge
   * of a door or a limb. A body that only slides has no turn.
   */
  export interface IBody {
    /** Its solids in its own frame. */
    readonly solids: readonly IAutoMovieRigSolid[];

    /** Place of its frame in the world at interval start. */
    readonly place: IAutoMovieRigidTransform;

    /** Way of the origin of its frame over the interval, world metres. */
    readonly shift: IAutoMovieVector3;

    /**
     * Turn about the origin of its frame over the interval: the world axis times the
     * angle in radians, which may be more than one turn.
     */
    readonly turn: IAutoMovieVector3;

    /** The source's authority for the supplied solids over this interval. */
    readonly basis: "displayed" | "proxy";
  }

  /** One pair of bodies read on the same uninterrupted source clock. */
  export interface IProps {
    /** First body or null when the source cannot certify this motion. */
    readonly first: IBody | null;

    /** Second body or null when the source cannot certify this motion. */
    readonly second: IBody | null;

    /** Inclusive start, layer-local seconds. */
    readonly startSeconds: number;

    /** Inclusive end, strictly later than start, on the same clock. */
    readonly endSeconds: number;

    /**
     * Nonnegative depth allowed throughout this interval, metres.
     *
     * @minimum 0
     */
    readonly maxPenetration: number;

    /**
     * Metres of depth beyond the allowed one that may pass as clear.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;

    /** Maximum intervals that can be examined. */
    readonly maxIntervals: number;
  }

  /** A bound proves that the permitted depth holds over the whole interval. */
  export interface IClear {
    /** Discriminant of the proved clearance. */
    type: "clear";

    /** Whether both bodies represent the displayed solids. */
    basis: IBody["basis"];

    /** Intervals examined. */
    compared: number;
  }

  /** A sampled violation of the permitted depth, with its witness. */
  export interface ISampled {
    /** A proxy result means that the solids of at least one body are proxies. */
    type: "confirmed" | "proxy";

    /** Seconds of the actual sample on the input clock. */
    seconds: number;

    /** Start of the enclosing interval on the input clock. */
    startSeconds: number;

    /** End of the enclosing interval on the input clock. */
    endSeconds: number;

    /** Distance of the two bodies at the sample, negative for a depth, metres. */
    separation: number;

    /** Middle between the deepest points of both bodies, world metres. */
    point: IAutoMovieVector3;

    /** Intervals examined before finding the sample. */
    compared: number;
  }

  /** The supplied motion or search cannot establish coverage. */
  export type Deferral = IAutoMovieCollisionError["kind"];

  /** Search progress when no clearance proof or violation could be established. */
  export interface IDeferred {
    /** The query could not establish coverage. */
    type: "deferred";

    /** Why the remaining coverage could not be established. */
    reason: Deferral;

    /** Intervals examined before deferral. */
    compared: number;
  }

  /** A deterministic result for the supplied geometry and work budget. */
  export type IResult = IAutoMovieResult<IClear | ISampled, IAutoMovieCollisionError, IDeferred>;
}
