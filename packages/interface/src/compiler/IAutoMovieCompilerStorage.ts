/**
 * Host storage for private compiler products.
 *
 * The compiler selects the address, verifies the bytes and adopts the result.
 */
export interface IAutoMovieCompilerStorage {
  /** Null means absent. Reject the promise for an I/O failure. */
  read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null>;

  /**
   * Read generation/size metadata and, unless `options.payload === false` or
   * `size > options.maximumBytes`, the payload bytes from the same opened file generation.
   *
   * When `options.payload === false` (forced replacement) or `size > options.maximumBytes`,
   * implementations read only the generation/size header (zero payload bytes) and return
   * `{ generation, size, bytes: null }`. Aborting `options.signal` rejects without leaking handles.
   */
  readBounded?(
    address: string,
    options: IAutoMovieCompilerStorage.IReadOptions,
  ): Promise<IAutoMovieCompilerStorage.IReadResult | null>;

  /**
   * Write a content-addressed object without changing the active entry.
   *
   * A generation conflict returns false. I/O failure rejects the promise
   * and preserves the previous bytes. The host can reclaim unused objects.
   */
  store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean>;
}

export declare namespace IAutoMovieCompilerStorage {
  export interface IIdentity {
    /** Digest of the production module and its transitive declaration inputs. */
    readonly productionDigest: string;
    /** Digest of the loaded SDK and all implementations, including geometry. */
    readonly compilerDigest: string;
    readonly runtime: string;
    readonly platform: string;
    readonly architecture: string;
  }

  export interface IReadOptions {
    /**
     * Maximum payload size in bytes to read. When the stored payload exceeds this
     * limit, implementations read only header metadata and return `bytes: null`.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly maximumBytes?: number;

    /**
     * Whether to read payload bytes when within `maximumBytes`. Set `false`
     * (forced replacement) to read only generation/size metadata with zero payload bytes.
     *
     * @default true
     */
    readonly payload?: boolean;

    /** Optional abort signal cancelling an in-flight bounded read. */
    readonly signal?: AbortSignal;
  }

  export interface IMetadata {
    /** Opaque storage generation for conditional publication. */
    readonly generation: string;
    /** Null when payload materialization was skipped (`payload: false` or `size > maximumBytes`). */
    readonly bytes: null;
    /**
     * Producer-reported payload size in bytes.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly size: number;
  }

  export interface IStored {
    /** Opaque storage generation for conditional publication. */
    readonly generation: string;
    readonly bytes: Uint8Array;
    /**
     * Producer-reported payload size in bytes.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly size: number;
  }

  /** Bounded read output: full stored payload or header-only metadata when skipped. */
  export type IReadResult =
    | IAutoMovieCompilerStorage.IStored
    | IAutoMovieCompilerStorage.IMetadata;

  export interface IWrite {
    /** Compiler-selected immutable content address, including its own bundle and format. */
    readonly address: string;
    /** Null requires that no object exists at the address. */
    readonly expected: string | null;
    /** Verified, independent bytes. The host never receives a writable memo. */
    readonly bytes: Uint8Array;
  }
}
