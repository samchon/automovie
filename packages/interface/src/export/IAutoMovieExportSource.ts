import type { IAutoMovieDeliveryCrop } from "../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieExportError } from "../errors/IAutoMovieExportError";
import type { IAutoMoviePropSpec } from "../harness/IAutoMoviePropSpec";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieProductionFrameRate } from "../production/timeline/IAutoMovieProductionFrameRate";
import type { IAutoMovieSceneDisplay } from "../scene/IAutoMovieSceneDisplay";
import type { IAutoMovieExportOutcome } from "./IAutoMovieExportOutcome";
import type { IAutoMovieExportRequest } from "./IAutoMovieExportRequest";
import type { IAutoMovieExportResource } from "./IAutoMovieExportResource";

/** Synchronous provider of admitted data for one export operation. */
export interface IAutoMovieExportSource {
  /**
   * Pin the requested generation or return null if unavailable.
   *
   * Finish any exclusive copies within the request's capture budget before
   * returning. Never bind a live editor buffer or reuse another lease.
   * Report every located finding through `reject` before returning. Beside a
   * generation it tells what the delivery goes on without or takes instead, and
   * beside null why there is none. Null without a finding is reported as an
   * unavailable revision. Wrappers must forward `reject` to the underlying source.
   */
  acquire(
    request: IAutoMovieExportRequest,
    reject?: (error: IAutoMovieExportError) => void,
  ): IAutoMovieExportSource.IGeneration | null;
}

export namespace IAutoMovieExportSource {
  /**
   * An immutable lease or a complete detached transfer until release.
   *
   * The provider guarantees that each referenced record and buffer stays
   * unchanged. The revision check detects replacement, not in-place writes.
   * Readers for animated bindings must use the same immutable generation.
   */
  export interface IGeneration {
    /** Provider identity covering rest data, topology, detail and all bindings. */
    readonly revision: string;

    /** Only normalized right-handed Y-up data may enter delivery. */
    readonly basis: "right-handed-y-up" | "right-handed-z-up" | "left-handed-y-up";

    /**
     * Must equal one after upstream normalization to metres.
     *
     * @minimum 1
     * @maximum 1
     */
    readonly metersPerUnit: number;

    /**
     * Bytes copied synchronously for this operation.
     *
     * @minimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly captureBytes: number;

    /** Admitted models, indexed by model ID at capture. */
    readonly models: readonly IAutoMovieModel[];

    /**
     * Read immutable initial morph weights for a selected mesh in its authored
     * target order. The placement is null for a standalone model. Omission or
     * a null result means neutral zero weights. Return all targets, including
     * driven and empty channels, from the same generation as the geometry.
     */
    readonly morphWeights?: (
      model: string,
      part: string,
      placement: string | null,
    ) => ArrayLike<number> | null;

    /** Staged props, each with its own model. */
    readonly props?: readonly IAutoMoviePropSpec[];

    /** Staged scenes in delivery order, empty for a standalone model. */
    readonly scenes: readonly IAutoMovieSceneDisplay[];

    /** Evaluation bindings scoped to the requested subject. */
    readonly clips: readonly IClip[];

    /** Output clock and staged segments for production requests only. */
    readonly production: IProduction | null;

    /** Available external resources, independent of their host locations. */
    readonly resources: readonly IAutoMovieExportResource[];

    /** Conversion decisions already made by the upstream evaluator. */
    readonly outcomes: readonly IAutoMovieExportOutcome[];

    /** Release the reader and its pinned inputs exactly once without throwing. */
    release(): void;
  }

  /** Duration of a bound evaluator in seconds, including its terminal sample. */
  export interface IClip {
    /** Unique binding ID within this subject. */
    readonly id: string;

    /**
     * Duration in seconds.
     *
     * @minimum 0
     */
    readonly duration: number;

    /**
     * Final local channels for the selected hierarchy. Omit together with
     * sample for metadata-only admission. Writing a timed delivery requires
     * both, with all constraints, attachments and retiming already composed.
     */
    readonly channels?: readonly IChannel[];

    /**
     * Source seconds at which the value before may differ from the value from
     * there on. A producer that knows them saves the reading of both limits at
     * every other key. Omitted, any key may be one.
     */
    readonly breaks?: readonly number[];

    /**
     * Evaluate every channel at one source time. Return arrays in channel
     * order, borrowed until the next call. Retain an owned copy of any values
     * needed later, including the opening frame. The two limits are distinct from
     * the value at the cut and must use the exact cut, never a time offset.
     * Return a located export error when the selected hierarchy cannot
     * represent the evaluated frame. The first such error stops all further
     * sampling, including reads for default values.
     */
    readonly sample?: (
      seconds: number,
      side: "before" | "at" | "after",
    ) => readonly ArrayLike<number>[] | IAutoMovieExportError;
  }

  /** A prepared channel in the final hierarchy's parent frame. */
  export interface IChannel {
    /**
     * Structured source path in the delivery report. A standalone joint
     * uses ["model", modelId, "joint", linkId]. A staged root uses
     * ["scene", sceneId, "placement", placementId]. Append "part" and
     * the part ID for its local transform or morph weights. Joint frames are
     * rigid, so a scale on one is left out with a finding.
     *
     * @minItems 1
     */
    readonly source: readonly string[];

    /**
     * Metre translation, xyzw unit quaternion, local scale or target-order
     * weights. A scale is positive, or zero on all three axes to hide what
     * the node holds. A ["scene", sceneId, "camera", id] may also animate vertical
     * yfov in radians. A ["scene", sceneId, "light", id] accepts linear RGB,
     * intensity in lux (directional) or candela (local), finite positive
     * range in metres or spot outer half-angle in radians. Optical properties
     * require KHR_animation_pointer outside snapshots. Use sampled for
     * nonlinear optical curves to check each encoded endpoint.
     */
    readonly path: "translation" | "rotation" | "scale" | "weights"
      | "yfov" | "intensity" | "range" | "color" | "coneAngle";

    /**
     * A producer guarantee on the composed channel. STEP holds the value
     * at a key until the next one. LINEAR interpolates vectors affinely
     * and rotations by shortest-path spherical interpolation. CUBICSPLINE
     * declares piecewise Hermite vectors with one-sided rates per second. A
     * cubic rotation runs that polynomial over its four numbers and divides
     * the result by its length. Its keys are unit quaternions to binary32,
     * and it must not pass zero. Use sampled for other continuous evaluators.
     */
    readonly interpolation: "STEP" | "LINEAR" | "CUBICSPLINE" | "sampled";

    /**
     * Required by CUBICSPLINE. The final parent-local derivative with respect
     * to seconds in this clip, after all retiming and chain-rule factors.
     * The incoming and outgoing rates can differ at the same key.
     */
    readonly derivative?: (
      seconds: number,
      side: "before" | "after",
    ) => ArrayLike<number>;

    /**
     * Strictly increasing source seconds. Include every change of law, cut,
     * contact, seam, handoff, extremum and mandatory verification sample.
     * All channels must agree with their law at the union of those times
     * and the span boundaries. Checking n unique times costs 3n - 2 samples
     * including their in-span limits, before refinement or derivative reads.
     * A clip with `breaks` reads the limits of those alone.
     */
    readonly times: readonly number[];
  }

  /** Production clock and the segments intersecting the requested interval. */
  export interface IProduction {
    /** Production ID in this generation. */
    readonly id: string;

    /** Exact rate of output frames per second. */
    readonly frameRate: IAutoMovieProductionFrameRate;

    /**
     * Total number of output frames.
     *
     * @exclusiveMinimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly frames: number;

    /**
     * Coverage of the requested output interval, each segment clipped to it. Two shots
     * of a dissolve overlap, and each keeps its full interval.
     */
    readonly segments: readonly ISegment[];
  }

  /** One staged evaluation on a half-open interval of output frames. */
  export interface ISegment {
    /**
     * Required to write the segment. Metadata-only admission may omit this.
     * Capture the evaluated opening, including inherited props and lighting,
     * and report all unrepresented source tracks in generation.outcomes.
     */
    readonly binding?: IShot;

    /** Staged scene ID. */
    readonly scene: string;

    /**
     * First included output frame.
     *
     * @minimum 0
     * @maximum 9007199254740990
     * @multipleOf 1
     */
    readonly start: number;

    /**
     * First excluded output frame.
     *
     * @exclusiveMinimum 0
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly end: number;
  }

  /** A shot occurrence evaluated before cropping the output range. */
  export interface IShot {
    /**
     * Stable shot identity, independent of its staged scene ID.
     *
     * @minLength 1
     */
    readonly shot: string;

    /**
     * Output frame of the original shot opening, before trimming.
     *
     * @minimum 0
     * @maximum 9007199254740990
     * @multipleOf 1
     */
    readonly origin: number;

    /**
     * Authored global playback second at the original opening. Elapsed local
     * time at later frames is measured by `IAutoMovieFilmFrameClock.seconds`
     * from this opening in exact rational arithmetic before rounding once to
     * binary64. Must equal zero when `origin` is zero, or lie strictly between
     * the displayed neighbouring output frames of `origin`. Omit for clips
     * evaluated on an independent occurrence-local frame grid. At the opening
     * itself elapsed time is always exactly zero.
     *
     * @minimum 0
     */
    readonly outputStartSeconds?: number;

    /**
     * Source time at the untrimmed output opening. Defaults to zero.
     *
     * @minimum 0
     */
    readonly sourceStartSeconds?: number;

    /**
     * Source seconds per output second. Defaults to one. The evaluation
     * binding already incorporates this affine map.
     *
     * @exclusiveMinimum 0
     */
    readonly rate?: number;

    /** Active source camera ID, null for a camera-free scene. */
    readonly camera: string | null;

    /**
     * Viewport width divided by height.
     *
     * @exclusiveMinimum 0
     */
    readonly aspectRatio: number;

    /** Normalized delivery window inside the uncropped gate. */
    readonly crop?: IAutoMovieDeliveryCrop;

    /**
     * Composed binding in seconds since origin, or null to hold an already
     * evaluated constant stage. Never hold a changing stage implicitly.
     */
    readonly clip: string | null;

    /** Whether vertex identities and connectivity persist throughout this interval. */
    readonly topology: "constant" | "changing";
  }
}
