/**
 * Optional host transport for private persistent products. The compiler selects
 * the address and verifies bytes. The host owns I/O and atomic replacement.
 */
export interface IAutoMovieCompilerStorage {
  /** Resolve the current production bundle and execution platform for this entry. */
  identity(entry: string): Promise<IAutoMovieCompilerStorage.IIdentity>;

  /** Null means absent. Reject the promise for an I/O failure. */
  read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null>;

  /**
   * Commit only if the expected object is still current. A concurrent write
   * returns false. Failure rejects and preserves the last accepted object.
   */
  replace(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean>;
}

export declare namespace IAutoMovieCompilerStorage {
  interface IIdentity {
    readonly bundleDigest: string;
    readonly runtime: string;
    readonly platform: string;
    readonly architecture: string;
  }

  interface IStored {
    /** Opaque storage generation for conditional publication. */
    readonly generation: string;
    readonly bytes: Uint8Array;
    /** Size in bytes reported by the producer, checked against the payload. */
    readonly size: number;
  }

  interface IWrite {
    /** Compiler-selected immutable content address, including its own bundle and format. */
    readonly address: string;
    /** Null requires that no object exists at the address. */
    readonly expected: string | null;
    /** Verified, independent bytes. The host never receives a writable memo. */
    readonly bytes: Uint8Array;
  }
}
