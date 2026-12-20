/**
 * Optional host transport for private persistent products. The compiler selects
 * the address and verifies bytes. Only the compiler can adopt a stored object.
 */
export interface IAutoMovieCompilerStorage {
  /** Read the host's current loaded bundle identities synchronously at entry and adoption. */
  identity(entry: string): IAutoMovieCompilerStorage.IIdentity;

  /** Null means absent. Reject the promise for an I/O failure. */
  read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null>;

  /**
   * Store by content address only. Never move an entry's active pointer.
   * A different storage generation returns false. Failure rejects and
   * preserves the previous bytes. Unadopted objects remain reclaimable.
   */
  store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean>;
}

export declare namespace IAutoMovieCompilerStorage {
  interface IIdentity {
    /** Digest of the production module and its transitive declaration inputs. */
    readonly productionDigest: string;
    /** Digest of the loaded SDK and all implementations, including geometry. */
    readonly compilerDigest: string;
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
