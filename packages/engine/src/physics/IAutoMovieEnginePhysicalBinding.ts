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
 * A simulation run's binding of scene bodies to transient solver handles.
 *
 * Handles are rebuilt in creation order after a snapshot restore. Per-body
 * lists follow the input's body order (`ids`); per-collider lists follow
 * the colliders' creation order, indexed by handle.
 */
export interface IAutoMovieEnginePhysicalBinding {
  /** Admitted immutable providers shared by fits within this run. */
  profiles: Record<string, IAutoMoviePhysicalProfile>;

  /** The immobile kinematic floor; omitted only during construction. */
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

  /** Outer surfaces eligible for compliant contact, by collider handle. */
  surfaces: IAutoMovieSolvePhysicalCompliantContacts.ISurface[];

  /** Each collider's owning body index, by handle; -1 for the floor. */
  owners: number[];

  /** Each body's persistent motor forces were already cleared on withdrawal. */
  released: boolean[];

  /** Whether each body's declared contact-triggered withdrawal has occurred. */
  contactReleased: boolean[];

  /** Released body positions in encounter order, with unmatched restored ids. */
  contactReleaseOrder: (number | string)[];

  /**
   * Each settled body's held segment states by bone; absent while unsettled.
   *
   * Frames repeat them bit for bit until the body wakes, its segments kept
   * kinematic meanwhile.
   */
  settled: (Record<string, IAutoMoviePhysicalSegmentState> | undefined)[];

  /** Consecutive cached frames each unsettled body has stayed still. */
  still: number[];

  /** Each body's dynamic bones in profile order, rebuilt after restore. */
  dynamic: string[][];

  /** Each body's pose and velocity corrections returning to authored motion. */
  handoffs: ((IAutoMoviePhysicalHandoff | undefined)[] | undefined)[];

  /** Actual ownership transitions, shared with the replay cache. */
  ownership: IAutoMoviePhysicalOwnershipEvent[];

  /** Requested and allocated support demand, never a measured impulse. */
  supportWrenches: IAutoMoviePhysicalSupportWrench[];

  /**
   * Each body's prepared disturbance response and its recorded inputs.
   *
   * Held until a new span replaces it; rebuilt from the inputs on restore.
   */
  spans: (IAutoMovieEnginePhysicalBinding.ISpansEntry | undefined)[];

  /** At most one transient recovery goal set per body and cached interval. */
  planned: (
    | AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMovieEnginePhysicalBinding.IPlannedRecovery>
    | undefined
  )[];

  /**
   * Each body's actual-root support motor targets.
   *
   * Rebuilt once per interval and after checkpoint restore.
   */
  supportPlanned: (
    | AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMoviePhysicalTargetInterval.IPlan>
    | undefined
  )[];

  /** Each body's joints' parent and child segment positions, in joint order. */
  links: IAutoMovieEnginePhysicalBinding.ILink[][];

  /** Each segment's carrying joint position, -1 for the root. */
  carriers: number[][];

  /** Each body's joint postorder for downstream gravity moments. */
  gravityOrder: number[][];

  /** Each body's parent-before-child segment order, the root first. */
  order: number[][];

  /** Each segment's descendants, itself first, for branch coordinate updates. */
  descendants: (readonly string[])[][];

  /** Each body's balance posture bones and required ancestors. */
  posture: (readonly string[])[];

  /** Each body's endpoint-owned descendants, with and without a posture. */
  supportCoordinates: IAutoMovieEnginePhysicalBinding.ISupportCoordinatesEntry[];

  /** Initialized convex queries shared by collider-relative tracking. */
  geometry?: IAutoMoviePreparePhysicalGeometry.IQueries;

  /**
   * Each body's fitted interval endpoints.
   *
   * Substeps interpolate one moving reference instead of holding the first.
   */
  contactTargets: (
    | AutoMovieEnginePhysicalTargetInterval.IPrepared<IAutoMoviePhysicalTargetInterval.IPlan>
    | undefined
  )[];

  /** Admitted coupled groups and their report sink, if any target has one. */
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
    /** The root lowering at the interval's end so legs reach, metres. */
    rootDrop: number;

    /** Each endpoint's fit residual by bone, metres. */
    residuals: Record<string, number>;

    /** The root lowering at the interval's start, metres. */
    fromRootDrop: number;
  }

  /**
   * One run's admitted coupled groups and completed report sink.
   *
   * The frame writer and native tracking read the same schedule.
   */
  export interface ICoupledTargetRun {
    /** Groups admitted with the run's input, by output step. */
    readonly schedule: ICoupledTargetSchedule;

    /**
     * Converged reports by output step and group position.
     *
     * A later report, such as a refit within the step, replaces the earlier.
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

  /** One group of borrowed, already admitted bodies at a sampled step. */
  export interface ICoupledTargetGroup
    extends IAutoMoviePhysicalCoupledTargetFit.IInterval {
    /**
     * The admitted input's own body records, in `members` order.
     *
     * Producers check them by identity against the live input.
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
    /** Whether the response plays, from the first admissible-handoff substep. */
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
    /** The support limbs' owned descendants outside the balance posture. */
    disjoint: readonly string[];
  }
}
