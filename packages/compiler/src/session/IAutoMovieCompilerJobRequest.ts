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
   * `storage`: the store failed. `stale`: the session closed or its store changed.
   */
  export type FindingKind = "run" | "result" | "storage" | "stale";
}
