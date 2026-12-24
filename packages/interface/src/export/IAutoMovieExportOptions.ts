import type { AutoMovieExportFeature } from "./AutoMovieExportFeature";
import type { AutoMovieExportMetric } from "./AutoMovieExportMetric";

/** Source identity and delivery constraints shared by all subjects. */
export interface IAutoMovieExportOptions {
  /**
   * Opaque provider revision covering every input, binding and resource.
   *
   * @minLength 1
   */
  readonly revision: string;

  /** Output format and recipient capabilities. */
  readonly target: IAutoMovieExportOptions.ITarget;

  /**
   * Level of detail of every imported model with several levels. Omit it for the
   * first level, which is the finest.
   */
  readonly detail?: IAutoMovieExportOptions.Detail;

  /** Positive integer limits. Reaching a limit never licenses a quality cut. */
  readonly limits: IAutoMovieExportOptions.ILimits;

  /** Features that the file must carry. A finding names each one that it lacks. */
  readonly required: readonly AutoMovieExportFeature[];

  /**
   * Nonnegative absolute tolerances, at most one per feature and metric.
   * Local animation budgets apply to channels in the corresponding units.
   * A local translation tolerance does not establish a world-surface bound.
   */
  readonly budgets: readonly IAutoMovieExportOptions.IBudget[];

  /**
   * Largest distance in metres of any drawn point in a clip from the source. Exchange
   * divides it between the sampled channels by how far each of them carries the surface,
   * and adds what follows to the budgets of `animation`. A budget that the request states
   * for the same unit stands. Without this bound or a budget a sampled channel is written
   * within a fixed error, with a finding.
   *
   * @exclusiveMinimum 0
   */
  readonly surfaceTolerance?: number;

  /** Changes to source semantics that the author accepts. A finding names any other. */
  readonly allow: readonly IAutoMovieExportOptions.IGrant[];
}

export namespace IAutoMovieExportOptions {
  /** How a level of an imported model is chosen. */
  export type Detail = IDetailLevel | IDetailTriangles;

  /** The level of a name. A model without it gives its first level, with a finding. */
  export interface IDetailLevel {
    /** Discriminator. */
    readonly type: "level";

    /**
     * Name of the level.
     *
     * @minLength 1
     */
    readonly level: string;
  }

  /** The first level within a limit. A model without one gives its last level, with a finding. */
  export interface IDetailTriangles {
    /** Discriminator. */
    readonly type: "triangles";

    /**
     * Most triangles of one model.
     *
     * @type uint
     */
    readonly maximum: number;
  }

  /** Capabilities of one version of a recipient. */
  export interface ITarget {
    /** JSON and relative resources, or one self-contained binary. */
    readonly format: "gltf" | "glb";

    /**
     * Recipient name and version identifying the import behavior.
     *
     * @minLength 1
     */
    readonly recipient: string;

    /** Exact glTF extension names the recipient understands. */
    readonly extensions: readonly string[];

    /**
     * Most positive influences per vertex that the recipient reads, across all
     * banks. The file holds them in banks of four, and a skin with more loses
     * its smallest ones under the influence budget.
     *
     * @type uint32
     * @minimum 1
     */
    readonly influences: number;

    /**
     * Color spaces in which the recipient reads one image with one sampler. `one` is a
     * recipient that keeps a single texture for such a pair, as Three.js r187 does. An
     * image that holds both color and data then gets a second, equal sampler. `any` is a
     * recipient that follows glTF, where the slot of a texture decides its space. Omit it
     * for `one`, which every recipient reads.
     */
    readonly samplerColorSpaces?: "one" | "any";

    /**
     * Fraction of a spot's cone occupied by the transition.
     * Required when approximating a hard spot edge for a punctual recipient.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly spotPenumbra?: number;
  }

  /** Hard limits on synchronous capture, output and sampling. */
  export interface ILimits {
    /**
     * Maximum bytes copied to detach the source at entry.
     *
     * @exclusiveMinimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly captureBytes: number;

    /**
     * Maximum combined file size in bytes.
     *
     * @exclusiveMinimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly outputBytes: number;

    /**
     * Maximum evaluations including independent checks. Omit it for as many as the
     * budgets need.
     *
     * @exclusiveMinimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly samples?: number;
  }

  /** A required bound on each conversion of one feature. */
  export interface IBudget {
    /** Feature under test. */
    readonly feature: AutoMovieExportFeature;

    /** Quantity and unit of the residual. */
    readonly metric: AutoMovieExportMetric;

    /**
     * Inclusive maximum in that unit.
     *
     * @minimum 0
     */
    readonly maximum: number;

    /** Whether a sampled maximum suffices or a continuous bound is required. */
    readonly coverage: "sampled" | "continuous";
  }

  /** Acceptance of one kind of loss, which accepts no other. */
  export interface IGrant {
    /** Feature that can change. */
    readonly feature: AutoMovieExportFeature;

    /** Accepted loss of editability, accuracy or the feature itself. */
    readonly loss: "baked" | "approximated" | "unsupported";

    /** Exact path components or null for every occurrence of this feature. */
    readonly source: readonly string[] | null;
  }
}
