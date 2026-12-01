import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSupportWrench,
} from "@automovie/interface";

import {
  physicalPlaybackInterpolation,
} from "./internal/physicalPlaybackInterpolation";
import { samplePhysicalOwnership } from "./internal/samplePhysicalOwnership";

/**
 * Owned fixed-step replay data. Readers never advance a solver. Checkpoints
 * contain complete WASM state; frames contain only display/audit quantities.
 * Simulation producers bound storage by admitted step and segment budgets; this
 * mutable container does not enforce those budgets on direct writes.
 */
export class AutoMovieEnginePhysicsCache {
  /**
   * Native controller, target-fitting and ownership policy epoch, included in
   * content identity.
   */
  public static readonly protocol: string = "automovie.physical-cache.v28";
  /** Stored with replay data so incompatible checkpoints never resume. */
  public readonly protocol: string = AutoMovieEnginePhysicsCache.protocol;
  /** Frame zero followed by every completed fixed step. */
  public readonly frames: IAutoMoviePhysicalFrame[] = [];
  /** Complete world snapshots addressed by step index. */
  public readonly checkpoints: Map<number, Uint8Array> = new Map();
  /** Contact episodes and compliance state are part of a restart checkpoint too. */
  public readonly controllerCheckpoints: Map<
    number,
    IAutoMoviePhysicalControllerCheckpoint
  > = new Map();
  /**
   * Causal native ownership changes; return explicitly uses position-based
   * kinematic authority.
   */
  public readonly ownership: IAutoMoviePhysicalOwnershipEvent[] = [];
  /**
   * Requested/allocated virtual support wrenches at cache instants. These are
   * motor-demand diagnostics; only native contact receipts measure achieved
   * floor force.
   */
  public readonly supportWrenches: IAutoMoviePhysicalSupportWrench[] = [];
  /** Recovery planner state is restored together with native and contact state. */
  public readonly balanceCheckpoints: Map<
    number,
    Record<string, IAutoMoviePhysicalRecoveryState>
  > = new Map();
  /** Actual recovery requests, exposed to the authored support-plan consumer. */
  public readonly recovery: Record<string, IAutoMoviePhysicalRecoveryState> =
    Object.create(null);
  /** Contact episodes, in start-time order. */
  public readonly contacts: IAutoMovieContactReceipt[] = [];
  /**
   * The film's authored nonzero impulses, in input order: velocity breaks `at`
   * reads as chords.
   */
  public readonly impulses: IAutoMoviePhysicalImpulseEvent[] = [];

  /**
   * Identity includes solver version, profiles, settings and all sampled
   * targets.
   */
  public constructor(
    /** SHA-256 of solver build and complete sampled inputs. */
    public readonly identity: string,
    /** Fixed steps per second. */
    public readonly rate: number,
    /** Complete film seconds. */
    public readonly duration: number,
  ) {}

  /**
   * Interpolate completed world-space cache frames at local film seconds.
   *
   * Rejects out-of-film time, an empty cache or missing bracketing frames.
   * Every frame must retain the same body/segment schema; direct cache writes
   * do not validate that invariant. Returns fresh poses and velocities: a
   * cached instant's record exactly, and between records each segment's
   * velocity-consistent cubic, or its chord over a contact or after an impulse
   * (`IAutoMoviePhysicsCache.at`).
   */
  public at(seconds: number): IAutoMoviePhysicalFrame {
    if (seconds < 0 || seconds > this.duration || this.frames.length === 0)
      throw new Error("Physics cache read outside completed film");
    const step: number = seconds * this.rate;
    const low: number = Math.floor(step);
    const a: IAutoMoviePhysicalFrame | undefined = this.frames[low];
    const b: IAutoMoviePhysicalFrame | undefined = this.frames[Math.ceil(step)];
    if (!a || !b) throw new Error("Physics cache is incomplete");
    const t: number = step - low;
    const breaks: physicalPlaybackInterpolation.IBreaks = physicalPlaybackInterpolation.breaks(
      this.contacts,
      this.impulses,
      this.rate,
      low,
    );
    const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.create(null);
    for (const [id, segments] of Object.entries(a.bodies)) {
      const out: Record<string, IAutoMoviePhysicalSegmentState> = (bodies[id] =
        Object.create(null));
      for (const [bone, state] of Object.entries(segments))
        out[bone] = physicalPlaybackInterpolation.segment(
          state,
          b.bodies[id]![bone]!,
          1 / this.rate,
          t,
          physicalPlaybackInterpolation.broken(breaks, id, bone),
        );
    }
    return { seconds, bodies };
  }

  /**
   * Resolve recorded native ownership at a local film second.
   *
   * Uses actual substep transitions, including contact-triggered activation.
   * Rejects invalid time or a body/bone with no preceding ownership event.
   */
  public ownershipAt(
    body: string,
    bone: string,
    seconds: number,
  ): IAutoMoviePhysicalOwnershipEvent["kind"] {
    return samplePhysicalOwnership(
      this.ownership,
      this.duration,
      body,
      bone,
      seconds,
    );
  }
}
