import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalCoupledTargetFit,
  IAutoMoviePhysicalHandoff,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicalSupportWrench,
  IAutoMoviePhysicalTargetInterval,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSolvePhysicalCompliantContacts,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalTargetInterval } from "./AutoMovieEnginePhysicalTargetInterval";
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

  /** Each body's segments' bones, in profile segment order. */
  bones: string[][];

  /** Each body's live rigid segments, in profile segment order. */
  segments: AutoMovieEngineXpbdBody[][];

  /** Each body's solver joints, in profile joint order. */
  joints: AutoMovieEngineXpbdJoint[][];

  /** Contact source identity indexed by collider handle. */
  colliders: IAutoMovieContactReceipt["a"][];

  /**
   * Outer surfaces eligible for compliant contact, excluding rigid inner cores,
   * indexed by collider handle.
   */
  surfaces: IAutoMovieSolvePhysicalCompliantContacts.ISurface[];

  /**
   * The index of the scene body that owns each collider, by the collider's
   * handle; -1 for the floor.
   */
  owners: number[];

  /** Each body's persistent motor forces were already cleared on withdrawal. */
  released: boolean[];

  /** Whether each body's declared contact-triggered withdrawal has occurred. */
  contactReleased: boolean[];

  /** Released body positions in encounter order, with unmatched restored ids. */
  contactReleaseOrder: (number | string)[];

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
   * to authored motion, by segment.
   */
  handoffs: ((IAutoMoviePhysicalHandoff | undefined)[] | undefined)[];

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
  planned: (
    | AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMovieEnginePhysicalBinding.IPlannedRecovery>
    | undefined
  )[];

  /**
   * Each body's actual-root support motor targets, rebuilt once per interval
   * and after checkpoint restore.
   */
  supportPlanned: (
    | AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMoviePhysicalTargetInterval.IPlan>
    | undefined
  )[];

  /**
   * Each body's joints' parent and child segments, by their positions in the
   * profile, in profile joint order.
   */
  links: IAutoMovieEnginePhysicalBinding.ILink[][];

  /**
   * The joint that carries each body's segment, by its position in the profile,
   * -1 for the root, in profile segment order.
   */
  carriers: number[][];

  /**
   * Each body's joint postorder for linear-work downstream gravity moments, by
   * the joints' positions in the profile.
   */
  gravityOrder: number[][];

  /**
   * Each body's stable parent-before-child segment order for coherent authored
   * reconstruction, by the segments' positions in the profile, the root first.
   */
  order: number[][];

  /**
   * Each body's exact descendants of each segment, the segment itself first, in
   * profile segment order, compiled once for related-branch coordinate updates.
   */
  descendants: (readonly string[])[][];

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
   * Each body's fitted interval endpoints; solver substeps interpolate one
   * coherent moving reference instead of holding its first sample.
   */
  contactTargets: (
    | AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMoviePhysicalTargetInterval.IPlan>
    | undefined
  )[];

  /**
   * Admitted coupled groups and their report sink; omitted when no target
   * declares a group.
   */
  coupling?: IAutoMovieEnginePhysicalBinding.ICoupledTargetRun;
}

/** Named shapes of `IAutoMovieEnginePhysicalBinding`. */
export namespace IAutoMovieEnginePhysicalBinding {
  /** A joint's two segments, by their positions in the profile. */
  export interface ILink {
    /** The segment that carries the joint. */
    parent: number;

    /** The segment the joint carries. */
    child: number;
  }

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
     * Groups admitted with the run's input, by output step; a step without a
     * group holds none.
     */
    readonly schedule: ICoupledTargetSchedule;

    /**
     * Converged reports by output step and the group's position in the
     * schedule. A later report replaces the earlier one, as a refit within the
     * step does.
     */
    readonly fits: (
      | (IAutoMoviePhysicalCoupledTargetFit.IConverged | undefined)[]
      | undefined
    )[];
  }

  /** Each output step's groups, in the order of their names. */
  export type ICoupledTargetSchedule = readonly (
    | readonly ICoupledTargetGroup[]
    | undefined
  )[];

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
    /** Whether the response ended and any played offsets were handed back. */
    handed?: boolean;

    /** The last substep actually played by the pose tracker. */
    played?: ISpanPlayback;
    /**
     * Whether the response has started to play, from the first substep the
     * body's poses were admissible for handoff.
     */
    started?: boolean;
  }

  /** A disturbance sample shared by pose tracking and contact recording. */
  export interface ISpanPlayback {
    /** Completed substep time in seconds. */
    time: number;

    /** Sample computed by the pose tracker at that time. */
    sample: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample;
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
