import type {
  IAutoMovieContactReceipt,
  IAutoMovieEntry,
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
 *
 * Scene bodies are addressed by their index in the input's bodies
 * (`ids`), and colliders by their handle; each per-body list follows the
 * input's body order and each per-collider list the colliders' creation order.
 */
export interface IAutoMovieEnginePhysicalBinding {
  /** Admitted immutable providers shared by fits within this run. */
  profiles: Record<string, IAutoMoviePhysicalProfile>;

  /**
   * Immobile position-kinematic floor; omitted only while the binding is being
   * constructed.
   */
  floor?: AutoMovieEngineXpbdBody;

  /** The scene bodies' ids, in the input's body order. */
  ids: readonly string[];

  /** Each body's live rigid segments by bone, in profile segment order. */
  segments: IAutoMovieEntry<string, AutoMovieEngineXpbdBody>[][];

  /** Each body's solver joints by joint id, in profile joint order. */
  joints: IAutoMovieEntry<string, AutoMovieEngineXpbdJoint>[][];

  /** Contact source identity indexed by collider handle. */
  colliders: IAutoMovieContactReceipt["a"][];

  /**
   * Outer surfaces eligible for compliant contact, excluding rigid inner cores,
   * indexed by collider handle.
   */
  surfaces: IAutoMovieSolvePhysicalCompliantContacts.ISurface[];

  /** Each body's persistent motor forces were already cleared on withdrawal. */
  released: boolean[];

  /** Bodies whose declared contact-triggered withdrawal has actually occurred. */
  contactReleased: string[];

  /**
   * Each settled body's held segment states by bone, absent while it is
   * unsettled: the frames repeat them bit for bit until the body wakes, and
   * the solver leaves its segments kinematic meanwhile
   * (`settlePhysicalBodies`).
   */
  settled: (Record<string, IAutoMoviePhysicalSegmentState> | undefined)[];

  /**
   * Consecutive cached frames each unsettled body has stayed still, zero when
   * it has not.
   */
  still: number[];

  /**
   * Each body's dynamically owned bones in profile order, rebuilt from the
   * bodies' kinds after restore.
   */
  dynamic: string[][];

  /**
   * Each body's serialized relative pose/velocity corrections during return
   * to authored motion.
   */
  handoffs: (Record<string, IAutoMoviePhysicalHandoff> | undefined)[];

  /** Actual ownership transitions, shared with the replay cache. */
  ownership: IAutoMoviePhysicalOwnershipEvent[];

  /**
   * Virtual requested/allocated support demand, never a measured solver
   * impulse.
   */
  supportWrenches: IAutoMoviePhysicalSupportWrench[];

  /**
   * Each body's prepared disturbance response and the recorded inputs it was
   * prepared from (`preparePhysicalDisturbanceSpan`), held until a new span
   * replaces it; rebuilt from the inputs after a restore.
   */
  spans: (IAutoMovieEnginePhysicalBinding.ISpansEntry | undefined)[];

  /**
   * At most one transient set of recovery motor goals per body and cached
   * interval.
   */
  planned: (IAutoMovieEnginePhysicalBinding.IPlannedRecovery | undefined)[];

  /**
   * Each body's actual-root support motor targets, rebuilt once per interval
   * and after checkpoint restore.
   */
  supportPlanned: (IAutoMoviePhysicalTargetInterval.IPlan | undefined)[];

  /** Each body's joint postorder for linear-work downstream gravity moments. */
  gravityOrder: IAutoMoviePhysicalJoint[][];

  /**
   * Each body's stable parent-before-child segment order for coherent
   * authored reconstruction.
   */
  order: IAutoMoviePhysicalSegment[][];

  /** Each body's immutable parent joints by child bone. */
  jointByChild: IAutoMovieEntry<string, IAutoMoviePhysicalJoint>[][];

  /**
   * Each body's exact descendant lists by bone, compiled once for
   * related-branch coordinate updates.
   */
  descendants: IAutoMovieEntry<string, readonly string[]>[][];

  /** Each body's balance posture bones and required ancestors. */
  posture: (readonly string[])[];

  /**
   * Each body's endpoint-owned descendants with and without an active balance
   * posture.
   */
  supportCoordinates: IAutoMovieEnginePhysicalBinding.ISupportCoordinatesEntry[];

  /** Initialized convex queries shared by collider-relative tracking. */
  geometry?: IAutoMoviePreparePhysicalGeometry.IQueries;

  /**
   * Each body's authored interval coefficients, rebuilt from admitted targets
   * after restore.
   */
  authoredTargets: (IAutoMovieSamplePhysicalAuthoredTargets.IPlan | undefined)[];

  /**
   * Each body's fitted interval endpoints; solver substeps interpolate one
   * coherent moving reference instead of holding its first sample.
   */
  contactTargets: (IAutoMoviePhysicalTargetInterval.IPlan | undefined)[];

  /**
   * Admitted coupled groups and their report sink; omitted when no target
   * declares a group.
   */
  coupling?: IAutoMovieEnginePhysicalBinding.ICoupledTargetRun;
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
     * Groups admitted with the run's input, by output step in ascending order; a
     * step without a group has no entry.
     */
    readonly schedule: ICoupledTargetSchedule;

    /**
     * Converged reports, one per step and group. A later report for the same
     * step and group replaces the earlier one, as a refit within the step does.
     */
    readonly fits: IAutoMoviePhysicalCoupledTargetFit.IConverged[];
  }

  /** Each sampled step's groups, in step order. */
  export type ICoupledTargetSchedule = readonly IAutoMovieEntry<
    number,
    readonly ICoupledTargetGroup[]
  >[];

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
    all: readonly string[];
    /**
     * The owned descendants of the support limbs disjoint from the active
     * balance posture.
     */
    disjoint: readonly string[];
  }
}
