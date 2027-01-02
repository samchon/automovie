import type { IAutoMovieCompilerStorage } from "./IAutoMovieCompilerStorage";

/**
 * Make one heavy result outside the session, keep it and share it.
 *
 * The session knows neither what is made nor how. It joins equal requests, reads what is
 * stored, and stores only what `verify` accepts.
 */
export interface IAutoMovieCompilerJobRequest {
  /** What is made, such as the name of a product. Two names never share a result. */
  readonly name: string;

  /** Digest of everything the result is made from. */
  readonly identity: string;

  /** Fingerprint of the resolved SDK sources that make the result. */
  readonly sdkIdentity: string;

  /** Share this storage object across requests to share work that is running. */
  readonly storage: IAutoMovieCompilerStorage;

  /**
   * Maximum accepted length in bytes.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly maximumBytes: number;

  /** Queue after existing work and bypass previously stored bytes. */
  readonly replace?: boolean;

  /**
   * Optional experiment covering this request and its nested work.
   *
   * Pass the same trial to nested jobs. Shared work belongs to its dispatcher.
   * Read the trial after the last release, including disconnected verifiers.
   * Its limits judge the experiment and never change production admission.
   */
  readonly trial?: IAutoMovieCompilerJobRequest.ITrial;

  /**
   * Optional per-request cancellation signal.
   *
   * Aborting one caller settles only that caller as `stale` while preserving shared
   * in-flight work for surviving peers. Underlying storage reads or job runs abort
   * only when the last active caller disconnects or the session closes.
   */
  readonly signal?: AbortSignal;

  /**
   * Tell why bytes are no such result, or give null when they are.
   *
   * Stored bytes that are refused are made again. A new result that is refused is an
   * error, and this text is its reason. The bytes are a copy of its own.
   */
  readonly verify: (
    bytes: Uint8Array,
  ) => string | null | Promise<string | null>;

  /** Make the result. Stop on abort. A failed run receives no automatic retry. */
  readonly run: (
    signal: AbortSignal,
  ) => Promise<IAutoMovieCompilerJobRequest.IResult | IAutoMovieCompilerJobRequest.IFailure>;
}

export declare namespace IAutoMovieCompilerJobRequest {
  /** Cumulative debits for one outer request. */
  export type Resource =
    | "occurrences" | "boundaries" | "dependencies" | "drafts" | "retimes"
    | "renewals" | "attempts" | "operations" | "traversed";

  /** Byte measurements with independent high water marks. */
  export type Peak = "live" | "retained" | "rss";

  /** Each allowance is a nonnegative safe integer. Overrides can only tighten the trial. */
  export type ILimits = Readonly<Record<Resource | Peak, number>>;

  /** Dispatches observed separately from the total operation count. */
  export type Action =
    | "joins" | "reads" | "builds" | "verifications" | "publications"
    | "fallbacks" | "handouts" | "writes";

  /** The first exceeded allowance rejects the experiment even after cleanup. */
  export interface IUsage {
    /** A child is still running or did not return a complete, balanced account. */
    readonly incomplete: boolean;
    /** First unfinished dispatch when a bounded experiment stopped. */
    readonly stoppedAt?: string;
    readonly limits: ILimits;
    readonly exceeded: Resource | Peak | null;
    readonly spent: Readonly<Record<Resource | Action, number>>;
    readonly peak: Readonly<Record<Peak, number>>;
    /** Owned payload bytes excluding retained compiler records. */
    readonly live: number;
    /** Cumulative payload allocations made under reserve. */
    readonly allocated: number;
    /** Admission promises, separate from materialized payloads. */
    readonly reserved: number;
    readonly peakReserved: number;
  }

  /** A nonrenewable experiment shared by nested producers, verifiers and writers. */
  export interface ITrial {
    /** Give a child the remaining allowances and settle its terminal account once, even after cancellation. */
    readonly beginChild: (parentAllowance?: Partial<ILimits>) => {
      /** Forward the parent's stopping policy across the process boundary. */
      readonly mode?: "observe" | "bounded";
      readonly limits: ILimits;
      readonly finish: (usage: unknown) => void;
    };
    /** At an interruptible boundary, refuse an exhausted bounded trial before further work. */
    readonly checkpoint?: (stage: string, allocation?: number) => void;
    /** Charge before dispatch. False disqualifies further speculation. */
    readonly debit: (resource: Resource, count?: number) => boolean;
    /** Charge one dispatch and record its kind. */
    readonly dispatch: (action: Action) => void;
    /**
     * Supply the complete decision identity and exact new evidence for a retry.
     * Repeated evidence or a spent allowance leaves one conservative fallback.
     * The owner must also debit each attempt and its inner work.
     */
    readonly renew: (decision: string, evidence: string) => "retry" | "fallback" | "stop";
    /**
     * Reserve before allocating or promising space. Release once ownership ends.
     * Only mandatory teardown may use cleanup to account work after a refusal.
     */
    readonly reserve: (bytes: number, kind?: "allocation" | "admission" | "cleanup") => () => void;
    /** Test replacement of one session's retained contribution against all live owners. */
    readonly wouldExceedRetained?: (owner: object | undefined, projectedLocal: number) => boolean;
    /** Keep a transferred backing store once across overlapping views and pins. */
    readonly hold: (buffer: ArrayBufferLike) => () => void;
    /**
     * Report process high water or replace one session's retained byte count.
     * For a session, supply its stable owner and, when known, its live peak
     * before eviction. Concurrent sessions contribute to the same allowance.
     */
    readonly sample: (kind: "retained" | "rss", bytes: number, owner?: object, peakBytes?: number) => void;
    /** Replace a session's live footprint during a request, before its retained size settles. */
    readonly working?: (owner: object, bytes: number) => void;
    /** Read an independent snapshot including work after a disconnect. */
    readonly usage: () => IUsage;
  }

  /** What a job made. */
  export interface IResult {
    /** Digest of the inputs that were used. Another one than the request's is refused. */
    readonly identity: string;

    /** The result. The job hands them over and writes into them no more. */
    readonly bytes: Uint8Array;
  }

  /** Why a job made nothing. */
  export interface IFailure {
    /** The step that failed, in the words of whoever runs the job. */
    readonly stage: string;
    readonly message: string;
  }

  /**
   * `run`: the job failed. `result`: the request or its result is no valid one.
   * `storage`: the store failed. `stale`: the session closed, or its store or the entry changed.
   */
  export type FindingKind = "run" | "result" | "storage" | "stale";
}
