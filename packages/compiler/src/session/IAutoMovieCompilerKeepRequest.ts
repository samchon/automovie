import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * Compile something in the session, or take it from what an earlier process stored.
 *
 * It serves whatever the families of the session compile. The session stores the answers
 * that `run` asks for, not what `run` makes of them, so a result that holds functions or
 * readers is kept as well.
 */
export interface IAutoMovieCompilerKeepRequest<
  Value,
  Finding extends IAutoMovieError,
  Fallback = null,
> {
  /**
   * Plain data that names the result, such as its family and its id. Equal keys of one
   * entry share one object of the storage, and the last one stays.
   */
  readonly key: unknown;

  /**
   * Ask the session for the result, such as `() => compiler.environment.compile("yard")`.
   * It is called once and answers at once. What it takes from outside of the session is
   * not known to the storage.
   */
  readonly run: () => IAutoMovieResult<Value, Finding, Fallback>;
}

export declare namespace IAutoMovieCompilerKeepRequest {
  /** A result with the place where its answers are stored. */
  export interface IKept<Value> {
    /**
     * `restored`: every answer that it needs stood in the storage and is right today.
     * `rebuilt`: at least one was computed.
     */
    readonly type: "restored" | "rebuilt";

    /** What `run` answered. */
    readonly value: Value;

    /** Address of the stored bytes. */
    readonly address: string;

    /**
     * Stored bytes. Zero when nothing could be stored, which a warning tells.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly size: number;
  }

  /**
   * `storage`: the result stands, but it was not read or not stored. `stale`: the session
   * closed or its declarations changed during the work.
   */
  export type FindingKind = "storage" | "stale";
}
