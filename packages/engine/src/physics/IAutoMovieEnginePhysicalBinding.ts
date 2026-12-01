import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalCoupledTargetFit,
  IAutoMoviePhysicalHandoff,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicalSupportWrench,
  IAutoMoviePhysicalTargetInterval,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSamplePhysicalAuthoredTargets,
  IAutoMovieSolvePhysicalCompliantContacts,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";

/**
 * Solver handles are transient and rebuilt in creation order after snapshot
 * restore.
 */
export interface IAutoMovieEnginePhysicalBinding {
  /** Admitted immutable providers shared by fits within this run. */ profiles: Record<
    string,
    IAutoMoviePhysicalProfile
  >;
  /**
   * Immobile position-kinematic floor; omitted only while the binding is being
   * constructed.
   */ floor?: AutoMovieEngineXpbdBody;
  /** Scene/body segment keys to live rigid bodies. */ bodies: Map<
    string,
    AutoMovieEngineXpbdBody
  >;
  /** Body/joint keys to solver joints. */ joints: Map<
    string,
    AutoMovieEngineXpbdJoint
  >;
  /** Contact source identity indexed by collider handle. */ colliders: Map<
    number,
    IAutoMovieContactReceipt["a"]
  >;
  /** Outer surfaces eligible for compliant contact, excluding rigid inner cores. */ surfaces: Map<
    number,
    IAutoMovieSolvePhysicalCompliantContacts.ISurface
  >;
  /** Bodies whose persistent motor forces were already cleared on withdrawal. */ released: Set<string>;
  /** Bodies whose declared contact-triggered withdrawal has actually occurred. */ contactReleased: Set<string>;
  /**
   * Settled bodies' held segment states by body, then bone: the frames repeat
   * them bit for bit until the body wakes, and the solver leaves its segments
   * kinematic meanwhile (`settlePhysicalBodies`).
   */ settled: Map<string, Record<string, IAutoMoviePhysicalSegmentState>>;
  /** Consecutive cached frames each unsettled body has stayed still. */ still: Map<
    string,
    number
  >;
  /** Current dynamic ownership, rebuilt from the bodies' kinds after restore. */ dynamic: Map<
    string,
    Set<string>
  >;
  /**
   * Serialized relative pose/velocity corrections during return to authored
   * motion.
   */ handoffs: Map<string, Record<string, IAutoMoviePhysicalHandoff>>;
  /** Actual ownership transitions, shared with the replay cache. */ ownership: IAutoMoviePhysicalOwnershipEvent[];
  /**
   * Virtual requested/allocated support demand, never a measured solver
   * impulse.
   */ supportWrenches: IAutoMoviePhysicalSupportWrench[];
  /**
   * Each body's prepared disturbance response and the recorded inputs it was
   * prepared from (`preparePhysicalDisturbanceSpan`), held until a new span
   * replaces it; rebuilt from the inputs after a restore.
   */ spans: Map<string, IAutoMovieEnginePhysicalBinding.ISpansEntry>;

  /**
   * At most one transient set of recovery motor goals per body and cached
   * interval.
   */ planned: Map<string, IAutoMovieEnginePhysicalBinding.IPlannedRecovery>;
  /**
   * Actual-root support motor targets, rebuilt once per interval and after
   * checkpoint restore.
   */ supportPlanned: Map<string, IAutoMoviePhysicalTargetInterval.IPlan>;
  /** Reused per-body segment maps; no solver bodies escape the run. */ segments: Map<
    string,
    Map<string, AutoMovieEngineXpbdBody>
  >;
  /** Joint postorder for linear-work downstream gravity moments. */ gravityOrder: Map<
    string,
    IAutoMoviePhysicalJoint[]
  >;
  /** Stable parent-before-child order for coherent authored reconstruction. */ order: Map<
    string,
    IAutoMoviePhysicalSegment[]
  >;
  /** Immutable profile parent joints, indexed once per binding. */ jointByChild: Map<
    string,
    Map<string, IAutoMoviePhysicalJoint>
  >;
  /** Exact descendant lists compiled once for related-branch coordinate updates. */ descendants: Map<
    string,
    Map<string, readonly string[]>
  >;
  /** Balance posture ownership and required ancestors, compiled once. */ posture: Map<
    string,
    ReadonlySet<string>
  >;
  /** Endpoint-owned descendants with and without an active balance posture. */ supportCoordinates: Map<
    string,
    IAutoMovieEnginePhysicalBinding.ISupportCoordinatesEntry
  >;
  /** Initialized convex queries shared by collider-relative tracking. */ geometry?: IAutoMoviePreparePhysicalGeometry.IQueries;
  /** Authored interval coefficients rebuilt from admitted targets after restore. */ authoredTargets: Map<
    string,
    IAutoMovieSamplePhysicalAuthoredTargets.IPlan
  >;
  /**
   * Fitted interval endpoints; solver substeps interpolate one coherent moving
   * reference instead of holding its first sample.
   */ contactTargets: Map<string, IAutoMoviePhysicalTargetInterval.IPlan>;
  /**
   * Admitted coupled groups and their report sink; omitted when no target
   * declares a group.
   */ coupling?: IAutoMovieEnginePhysicalBinding.ICoupledTargetRun;
}

/** Named shapes of `IAutoMovieEnginePhysicalBinding`. */
export namespace IAutoMovieEnginePhysicalBinding {
  /** One body's recovery motor goals for a cached interval. */
  export interface IPlannedRecovery
    extends IAutoMoviePhysicalTargetInterval.IPlan {
    /**
     * The root lowering the goals request at the interval's end, so the legs
     * reach their supports, metres.
     */
    rootDrop: number;

    /** Each endpoint's fit residual by bone, metres. */
    residuals: Record<string, number>;

    /** The root lowering at the interval's start, metres. */
    fromRootDrop: number;
  }

  /**
   * Admitted groups and the completed report sink of one simulation run. Both the
   * kinematic frame writer and native tracking read the same schedule.
   */
  export interface ICoupledTargetRun {
    /**
     * Groups admitted with the run's input, keyed by output step.
     */
    readonly schedule: ICoupledTargetSchedule;

    /**
     * Publish converged reports. A later report for the same step and group
     * replaces the earlier one, as a refit within the step does.
     */
    readonly record: (
      reports: readonly IAutoMoviePhysicalCoupledTargetFit.IConverged[],
    ) => void;
  }

  /**
   * Sparse schedule of coupled groups in exact authored interval order.
   */
  export type ICoupledTargetSchedule = ReadonlyMap<
    number,
    readonly ICoupledTargetGroup[]
  >;

  /**
   * One group of borrowed, already admitted bodies at a sampled step.
   */
  export interface ICoupledTargetGroup
    extends IAutoMoviePhysicalCoupledTargetFit.IInterval {
    /**
     * The admitted input's own body records, borrowed in the same ordinal order
     * as `members`. Producers check them by identity against the live input.
     */
    readonly bodies: readonly IAutoMoviePhysicalSimulationInput.IBody[];
  }
  /** The `spans` of `IAutoMovieEnginePhysicalBinding`. */
  export interface ISpansEntry {
    /** The recorded inputs the span was prepared from. */
    input: NonNullable<IAutoMoviePhysicalRecoveryState["span"]>;
    /** The prepared disturbance response. */
    span: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult;
    /** Whether the settled response was handed back to the controller. */
    handed?: boolean;
    /**
     * Whether the response has started to play, from the first substep the
     * body's poses were admissible for handoff.
     */
    started?: boolean;
  }

  /** The `supportCoordinates` of `IAutoMovieEnginePhysicalBinding`. */
  export interface ISupportCoordinatesEntry {
    /** The support limbs' owned descendants with nothing excluded. */
    all: ReadonlySet<string>;
    /**
     * The owned descendants of the support limbs disjoint from the active
     * balance posture.
     */
    disjoint: ReadonlySet<string>;
  }
}
