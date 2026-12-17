import type { IAutoMovieContactReceipt } from "./IAutoMovieContactReceipt";
import type { IAutoMoviePhysicalControllerCheckpoint } from "./IAutoMoviePhysicalControllerCheckpoint";
import type { IAutoMoviePhysicalFrame } from "./IAutoMoviePhysicalFrame";
import type { IAutoMoviePhysicalImpulseEvent } from "./IAutoMoviePhysicalImpulseEvent";
import type { IAutoMoviePhysicalOwnershipEvent } from "./IAutoMoviePhysicalOwnershipEvent";
import type { IAutoMoviePhysicalRecoveryState } from "./IAutoMoviePhysicalRecoveryState";
import type { IAutoMoviePhysicalSupportWrench } from "./IAutoMoviePhysicalSupportWrench";

/**
 * Fixed-step display/audit frames and complete state needed to restart the same
 * physical performance.
 *
 * Frames use local film seconds at cached rate; checkpoint keys count cached
 * intervals, while ownership and contact samples may carry finer native times.
 * AutoMovieCorePhysicalSimulation fills this cache and freezes published
 * ordinary records. Methods allocate samples, but public arrays, Maps and
 * snapshot buffers are borrowed producer state. readonly prevents property
 * reassignment, not list or typed-buffer mutation. Consumers must preserve
 * snapshots and records; frames alone cannot restore native/controller state.
 */
export interface IAutoMoviePhysicsCache {
  /** Stored with replay data so incompatible checkpoints never resume. */
  readonly protocol: string;

  /**
   * Borrowed producer array containing frame zero then every completed cached
   * interval. Completed simulation freezes its ordinary records; direct cache
   * construction can leave it incomplete.
   */
  readonly frames: IAutoMoviePhysicalFrame[];

  /**
   * Borrowed list from cached interval index to opaque full native-world
   * snapshot bytes. List entries and typed arrays are not made immutable by
   * object freezing; consumers must not edit them.
   */
  readonly checkpoints: (Uint8Array | undefined)[];

  /**
   * Borrowed controller-state list paired with native snapshots at the same
   * cached indices; required to restore contacts, compliance, ownership and
   * target plans.
   */
  readonly controllerCheckpoints: (
    | IAutoMoviePhysicalControllerCheckpoint
    | undefined
  )[];

  /**
   * Causal native ownership changes; return explicitly uses position-based
   * kinematic authority.
   */
  readonly ownership: IAutoMoviePhysicalOwnershipEvent[];

  /**
   * Requested/allocated virtual support wrenches at cache instants. These are
   * motor-demand diagnostics; only native contact receipts measure achieved
   * floor force.
   */
  readonly supportWrenches: IAutoMoviePhysicalSupportWrench[];

  /**
   * Borrowed recovery-state list paired with native/controller checkpoints at
   * the same cached indices; preserve its contents for continuation.
   */
  readonly balanceCheckpoints: (
    | Record<string, IAutoMoviePhysicalRecoveryState>
    | undefined
  )[];

  /** Actual recovery requests, exposed to the authored support-plan consumer. */
  readonly recovery: Record<string, IAutoMoviePhysicalRecoveryState>;

  /** Contact episodes, in start-time order. */
  readonly contacts: IAutoMovieContactReceipt[];

  /**
   * The authored nonzero impulses the solver applies over the whole film, in
   * input order; each marks the cached interval it starts as a velocity break
   * for `at`.
   */
  readonly impulses: IAutoMoviePhysicalImpulseEvent[];

  /** SHA-256 of solver build and complete sampled inputs. */
  readonly identity: string;

  /** Fixed steps per second. */
  readonly rate: number;

  /** Complete film seconds. */
  readonly end: number;

  /**
   * Read local seconds in [0,duration] without advancing a solver.
   *
   * Returns a detached mutable frame. Cached instants and bit-identical
   * bounding records preserve the stored values exactly. Invalid time or
   * missing bounding frames throw.
   *
   * Between records, cubic Hermite position and cumulative cubic quaternion
   * rotation match the stored endpoint velocities. Their derivatives give
   * linear and angular velocity. The angular velocities can carry a spin past
   * half a turn. Only the residual rotation after accounting for the endpoint
   * tangents takes the shortest arc. Records carry no explicit turn count.
   *
   * If the segment touches a contact episode in the interval or an impulse
   * strikes its body at the start, position and both velocities interpolate
   * linearly. Rotation follows shortest-arc quaternion SLERP with normalized
   * linear interpolation for nearly coincident orientations.
   */
  at(t: number): IAutoMoviePhysicalFrame;

  /**
   * Return the last causal ownership event for body/bone at or before finite
   * local seconds in [0,duration], including substep transitions. Throws for
   * invalid time or absent matching history.
   */
  ownershipAt(
    body: string,
    bone: string,
    t: number,
  ): IAutoMoviePhysicalOwnershipEvent["kind"];
}
