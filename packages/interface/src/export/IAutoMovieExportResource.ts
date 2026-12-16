/** A required external asset pinned independently of a host path or URL. */
export interface IAutoMovieExportResource {
  /** Stable project asset ID. */
  readonly id: string;

  /**
   * Project digest of the complete encoded resource.
   *
   * @pattern ^sha256:[0-9a-f]{64}$
   */
  readonly digest: string;

  /** Declared media type of those bytes. */
  readonly mimeType: string;

  /**
   * Byte length verified before decoding.
   *
   * @exclusiveMinimum 0
   * @maximum 9007199254740991
   * @multipleOf 1
   */
  readonly bytes: number;

  /** Whether the project permits redistribution of this resource. */
  readonly distributable: boolean;

  /** Effective row origin and alpha convention for externally decoded textures. */
  readonly texture?: IAutoMovieExportResource.ITexture;
}

export namespace IAutoMovieExportResource {
  /** Appearance facts supplied by the same decoder as the source rendering. */
  export interface ITexture {
    /** Whether v = 0 samples the first or last file row. */
    readonly row: "first" | "last";

    /** Whether sampled RGB has already been multiplied by alpha. */
    readonly premultiplied: boolean;
  }
}
