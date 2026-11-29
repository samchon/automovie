import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionAudit } from "./IAutoMovieMotionAudit";

/**
 * Displayed-pose witnesses, time-windowed geometric promises and finite-sample
 * audit results.
 */
export namespace IAutoMovieMeasurePhysicalMotionConstraint {
  /**
   * A displayed bone-origin witness, a rigid local offset, a ray extension or a
   * blend between origins.
   *
   * The union excludes simultaneous localPoint, ray and blend; offsets and ray
   * distance are metres, while blend weight is dimensionless in [0,1].
   * measurePhysicalMotionConstraint resolves witnesses from the supplied body's
   * frame without modifying it; an omitted localPoint uses the bone origin.
   * Motion-audit admission checks bone references and parameters; measurement
   * rejects missing poses or coincident ray origins instead of inventing a
   * witness.
   */
  export type IAnchor = ILocalAnchor | IRayAnchor | IBlendAnchor;

  /** A bone's origin, or a rigid offset from it in the bone's frame. */
  export interface ILocalAnchor {
    /** Discriminator: a local witness; inferred when absent. */
    type?: "local";

    /** The bone the witness rides. */
    bone: string;

    /** The offset in the bone's frame, metres; the bone's origin when absent. */
    localPoint?: IAutoMovieVector3;

    /** Absent from a local witness. */
    ray?: never;

    /** Absent from a local witness. */
    blend?: never;
  }

  /** A point past a bone's origin on the line from another bone's origin. */
  export interface IRayAnchor {
    /** Discriminator: a ray witness; inferred from `ray` when absent. */
    type?: "ray";

    /** The bone whose origin the ray passes. */
    bone: string;

    /** The ray's source bone and its extension past `bone`. */
    ray: IRay;

    /** Absent from a ray witness. */
    localPoint?: never;

    /** Absent from a ray witness. */
    blend?: never;
  }

  /** A point between two bones' origins. */
  export interface IBlendAnchor {
    /** Discriminator: a blend witness; inferred from `blend` when absent. */
    type?: "blend";

    /** The bone the blend starts from. */
    bone: string;

    /** The other bone and the share of the way toward it. */
    blend: IBlend;

    /** Absent from a blend witness. */
    localPoint?: never;

    /** Absent from a blend witness. */
    ray?: never;
  }

  /** A ray from one bone's origin through the anchor bone's. */
  export interface IRay {
    /**
     * The bone whose origin the ray starts at; distinct from the anchor's bone
     * and never coincident with it.
     */
    from: string;

    /** How far past the anchor bone's origin the witness lies, metres, >= 0. */
    distance: number;
  }

  /** A blend toward another bone's origin. */
  export interface IBlend {
    /** The bone blended toward. */
    other: string;

    /**
     * The share of the way from the anchor bone's origin to `other`'s, in [0,
     * 1].
     */
    weight: number;
  }

  /**
   * A time-windowed goal, distance or bend promise evaluated against displayed
   * poses.
   *
   * Kind chooses required witnesses; limits use metres for goal/distance and
   * radians for bend, where straight is zero. The inclusive window uses film
   * seconds. AutoMovieEngineMotionAudit invokes optional enabled before
   * measuring and target only for enabled goal samples; callbacks are
   * synchronous, borrowed for the run and must not mutate poses. Admission
   * requires a nonblank label, an ordered window and at least one bound;
   * disabled samples are skipped. Callback failures and degenerate angle
   * geometry reject the audit.
   */
  export type IConstraint =
    | IGoalConstraint
    | IDistanceConstraint
    | IAngleConstraint;

  /** The identity, window, limits and phase predicate every constraint carries. */
  export interface IConstraintBase {
    /** Caller-owned measurement identity. */
    label: string;

    /** Inclusive first film second. */
    start: number;

    /** Inclusive last film second. */
    end: number;

    /** Inclusive lower acceptance limit; omitted means unbounded. */
    minimum?: number;

    /** Inclusive upper acceptance limit; omitted means unbounded. */
    maximum?: number;

    /**
     * Optional synchronous phase predicate at film seconds; only false skips
     * the sample. Omitted means enabled throughout the inclusive window;
     * exceptions reject the audit.
     */
    enabled?: (seconds: number) => boolean;
  }

  /** A Euclidean endpoint error against a desired point. */
  export interface IGoalConstraint extends IConstraintBase {
    /** Euclidean endpoint error. */
    kind: "goal";

    /** Actual displayed witness. */
    point: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

    /**
     * Synchronous desired world point in metres at the sampled film second;
     * must be finite and stable for that time. The audit neither retains nor
     * mutates the returned point.
     */
    target: (seconds: number) => IAutoMovieVector3;
  }

  /** A pairwise separation, including support-to-root spread. */
  export interface IDistanceConstraint extends IConstraintBase {
    /** Pairwise separation, including support-to-root spread. */
    kind: "distance";

    /** First witness. */
    from: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

    /** Second witness. */
    to: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

    /**
     * When true, measure world X/Z separation only; omitted or false includes
     * world Y.
     */
    horizontal?: boolean;
  }

  /** A bend from a straight three-point chain. */
  export interface IAngleConstraint extends IConstraintBase {
    /** Bend from a straight three-point chain. */
    kind: "angle";

    /** Proximal witness. */
    from: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

    /** Joint centre. */
    pivot: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

    /** Distal witness. */
    to: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;
  }

  /**
   * Promise of the complete finite-sample motion audit.
   *
   * Samples counts all sampled instants including both endpoints; findings
   * retains every measured bound violation, with units selected by its kind.
   * AutoMovieEngineMotionAudit.run allocates the result and finding records;
   * callers may edit them after the promise resolves. Invalid policies, missing
   * frames or callback failures reject instead of returning a partial passing
   * result; no findings certifies only sampled instants.
   */
  export type IRunResult = Promise<IRunResultValue>;

  /** The `IRunResult`. */
  export interface IRunResultValue {
    /**
     * Number of sampled instants: ceil((end-start)*rate)+1, including a final
     * sample clamped to end.
     */
    samples: number;

    /**
     * New mutable array of all violations encountered; empty means all supplied
     * checks passed at the sampled instants.
     */
    findings: IAutoMovieMotionAudit.IFinding[];
  }
}
