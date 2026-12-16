import type { AutoMovieExportFeature } from "./AutoMovieExportFeature";
import type { IAutoMovieExportObservation } from "./IAutoMovieExportObservation";
import type { IAutoMovieExportUnknown } from "./IAutoMovieExportUnknown";

/** A feature decision for a single source occurrence and destination. */
export interface IAutoMovieExportOutcome {
  /** Scope and ID pairs followed by an optional terminal property name. */
  readonly source: readonly string[];

  /** Capability or effect being transferred. */
  readonly feature: AutoMovieExportFeature;

  /** How the recipient can reproduce the feature. */
  readonly status: "preserved" | "baked" | "approximated" | "unsupported";

  /** Planned relative file and JSON pointer, or null for no representation. */
  readonly destination: IAutoMovieExportOutcome.IDestination | null;

  /**
   * One measured or unknown result per relevant quantity.
   *
   * @minItems 1
   */
  readonly evidence: readonly (IAutoMovieExportObservation | IAutoMovieExportUnknown)[];
}

export namespace IAutoMovieExportOutcome {
  /** The location of a feature in a delivered file. */
  export interface IDestination {
    /** Relative asset name. */
    readonly file: string;

    /** RFC 6901 pointer into the glTF document, including the GLB JSON chunk. */
    readonly pointer: string;
  }
}
