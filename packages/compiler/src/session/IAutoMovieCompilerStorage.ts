/**
 * Host storage for private compiler products.
 *
 * The compiler selects the address, verifies the bytes and adopts the result.
 */
export interface IAutoMovieCompilerStorage {
  /** Null means absent. Reject the promise for an I/O failure. */
  read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null>;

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

  export interface IWrite {
    /** Compiler-selected immutable content address, including its own bundle and format. */
    readonly address: string;
    /** Null requires that no object exists at the address. */
    readonly expected: string | null;
    /** Verified, independent bytes. The host never receives a writable memo. */
    readonly bytes: Uint8Array;
  }
}
