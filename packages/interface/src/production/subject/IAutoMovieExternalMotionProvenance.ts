import type { IAutoMovieExternalMotionBasis } from "./IAutoMovieExternalMotionBasis";
import type { IAutoMovieExternalMotionTake } from "./IAutoMovieExternalMotionTake";

/**
 * Byte-grounded motion facts recorded for an external animation asset.
 *
 * Take selection and retargeting consume this inventory separately.
 */
export interface IAutoMovieExternalMotionProvenance {
  /** Versioned ingest normalization profile selected for these bytes. */
  ingestProfile: "gltf-motion-v1";

  /**
   * Canonical hierarchy and rest basis inspected from the resident source
   * bytes.
   */
  basis: IAutoMovieExternalMotionBasis;

  /** Inspected animation takes in source index order. */
  takes: IAutoMovieExternalMotionTake[];
}
