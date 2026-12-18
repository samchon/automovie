/**
 * Manifest-owned identity of the exact external motion bytes the author chose.
 *
 * Adoption compares path and byte length with the inspection and checks digest
 * spelling. The digest remains the manifest owner's claim: equal path and
 * length alone do not prove equal byte content, so that owner must bind the
 * digest to the resident bytes before inspection.
 */
export interface IAutoMovieExternalMotionSource {
  /** Manifest path; it must be non-blank and equal the inspected path. */
  path: string;

  /**
   * `sha256:` plus 64 lowercase hex digits, pinned by the production manifest.
   *
   * @pattern ^sha256:[0-9a-f]{64}$
   */
  digest: string;

  /**
   * Resident byte count; a positive safe integer equal to the inspected one.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  byteLength: number;

  /**
   * The conversion that wrote these bytes from another format, such as FBX.
   * Absent when the performance arrived in this format.
   */
  conversion?: IAutoMovieExternalMotionSource.IConversion;
}

/** Records about a motion file's origin. */
export namespace IAutoMovieExternalMotionSource {
  /**
   * One conversion a production ran outside AutoMovie before import.
   *
   * AutoMovie reads the converted file only. The record keeps the original
   * identifiable and the converter repeatable.
   */
  export interface IConversion {
    /** The file the converter read. */
    original: Pick<
      IAutoMovieExternalMotionSource,
      "path" | "digest" | "byteLength"
    >;

    /** Converter name and exact version, as the converter reports them. */
    converter: {
      /** Its name. */
      name: string;

      /** Its version or commit. */
      version: string;
    };

    /** Animation stack or take converted, as the original names it. */
    stack: string;

    /** First and last converted second on the original's clock. */
    interval: {
      /** First second. */
      start: number;

      /** Last second. */
      end: number;
    };

    /**
     * Metres per length unit of the original.
     *
     * @exclusiveMinimum 0
     */
    metersPerUnit: number;

    /** Everything the converter dropped or approximated; empty when nothing. */
    losses: string[];
  }
}
