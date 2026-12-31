import type { IAutoMovieGeneratedAcquisition } from "../../architecture/IAutoMovieGeneratedAcquisition";
import type { IAutoMovieAssetEligibility } from "./IAutoMovieAssetEligibility";
import type { IAutoMovieAssetLicense } from "./IAutoMovieAssetLicense";
import type { IAutoMovieAssetProcessingStep } from "./IAutoMovieAssetProcessingStep";
import type { IAutoMovieAssetUse } from "./IAutoMovieAssetUse";

/**
 * Declared byte identity, acquisition metadata and typed uses of one project
 * asset. Current bytes must be verified by the host; original-source and
 * licence facts are descriptive.
 */
export interface IAutoMovieAssetProvenance {
  /** Canonical project-relative current asset path. */
  path: string;

  /** SHA-256 of the current bytes at {@link path}. */
  digest: string;

  /** Optional descriptive record of an earlier source revision. */
  original?: IAutoMovieAssetProvenance.IOriginal;

  /** Optional descriptive generation record. */
  generated?: IAutoMovieGeneratedAcquisition;

  /** Optional descriptive license metadata. */
  license?: IAutoMovieAssetLicense;

  /**
   * Optional decision about what the acquired variant may be used for. A record
   * that carries one is admitted only for the bytes and uses it permits.
   */
  eligibility?: IAutoMovieAssetEligibility;

  /** Optional ordered transformations associated with the current bytes. */
  processing?: IAutoMovieAssetProcessingStep[];

  /**
   * Non-empty production usage ledger.
   *
   * @minItems 1
   */
  uses: IAutoMovieAssetUse[];
}

/** Named shapes of `IAutoMovieAssetProvenance`. */
export namespace IAutoMovieAssetProvenance {
  /** The `original` of `IAutoMovieAssetProvenance`. */
  export interface IOriginal {
    /** Descriptive source location. */
    url: string;

    /** SHA-256 of the acquired original bytes. */
    digest: string;
  }
}
