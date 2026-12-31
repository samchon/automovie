/**
 * The decision about one acquired variant of an item, made on exact bytes. A
 * catalog label, display name or item id permits nothing: each use is decided
 * from a term, and a use that no term decides is refused.
 *
 * The record beside it keeps the earlier source revision in `original`, the
 * current digest in `digest` and the transformations in `processing`. A decision
 * covers only the bytes of {@link digest}, so changed bytes need a new one.
 */
export interface IAutoMovieAssetEligibility {
  /** Identifier of the item in its source. */
  item: string;

  /** Identifier of the acquired variant. Two variants may share a display name. */
  variant: string;

  /** The terms that were read for the grants. */
  terms: IAutoMovieAssetEligibility.ITerms;

  /** SHA-256 of the current bytes on which the grants were decided. */
  digest: string;

  /**
   * Number of those bytes.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  byteLength: number;

  /** Files that came beside the asset. Absent when none did. */
  sidecars?: IAutoMovieAssetEligibility.ISidecar[];

  /** Whether the file may be acquired. */
  acquisition: IAutoMovieAssetEligibility.IGrant;

  /** Whether the file may be uploaded to a service. */
  upload: IAutoMovieAssetEligibility.IGrant;

  /** Whether the file may be adapted. */
  adaptation: IAutoMovieAssetEligibility.IGrant;

  /** One grant for each named output that may show it. */
  outputs: IAutoMovieAssetEligibility.IOutputGrant[];

  /** Whether the source file may be shared. */
  sourceSharing: IAutoMovieAssetEligibility.IGrant;

  /** Whether a derivative, such as a reusable rig, may be redistributed. */
  redistribution: IAutoMovieAssetEligibility.IGrant;
}

/** Named shapes of `IAutoMovieAssetEligibility`. */
export namespace IAutoMovieAssetEligibility {
  /** The terms page and when it was read. */
  export interface ITerms {
    /** Page holding the terms. */
    url: string;

    /**
     * Date the page was read, `YYYY-MM-DD`.
     *
     * @pattern ^\d{4}-\d{2}-\d{2}$
     */
    read: string;
  }

  /** A file that came beside the asset. */
  export interface ISidecar {
    /** Canonical project-relative path. */
    path: string;

    /** SHA-256 of its bytes. */
    digest: string;
  }

  /** The decision about one use. */
  export interface IGrant {
    /** `unknown` is refused like `refused`. */
    verdict: "permitted" | "refused" | "unknown";

    /** The term that decides it, or what the terms leave open. */
    term: string;
  }

  /** The decision about showing the asset in one output. */
  export interface IOutputGrant extends IGrant {
    /** Exact production id of the output. */
    production: string;
  }
}
