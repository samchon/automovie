import {
  type AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerCollection,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerParts,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSharedStore,
  IAutoMovieError,
  IAutoMovieGarmentDeclaration,
  IAutoMovieResult,
  IAutoMovieStagingAudit,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import { AutoMovieCompilerEnvironment } from "./AutoMovieCompilerEnvironment";
import { AutoMovieCompilerFilm } from "./AutoMovieCompilerFilm";
import { AutoMovieCompilerModel } from "./AutoMovieCompilerModel";
import { AutoMovieCompilerMotion } from "./AutoMovieCompilerMotion";
import { AutoMovieCompilerStaging } from "./AutoMovieCompilerStaging";
import { auditStagings } from "./internal/audit/auditStagings";
import { refresh } from "./internal/bundle/refresh";
import { collection } from "./internal/content/collection";
import { describeFinding, renderPath } from "./internal/diagnostics";
import { createJobTrial } from "./internal/job/createJobTrial";
import { jobAddress } from "./internal/job/jobAddress";
import { createSharedStore } from "./internal/records/createSharedStore";
import { digestContent } from "./internal/records/digestContent";
import { AutoMovieCompilerModule, createSession } from "./internal/session";
import type { modelProviders } from "./internal/session/modelProviders";
import { statelessFilm } from "./internal/session/statelessFilm";
import { statelessMotion } from "./internal/session/statelessMotion";
import type {
  IAutoMovieCompilerBundle,
  IAutoMovieCompilerExecution,
  IAutoMovieCompilerGenerator,
  IAutoMovieCompilerJobRequest,
  IAutoMovieCompilerStorage,
} from "./session";

interface IFamilies {
  model?: AutoMovieCompilerModel;
  environment?: AutoMovieCompilerEnvironment;
  motion?: AutoMovieCompilerMotion;
  staging?: AutoMovieCompilerStaging;
  film?: AutoMovieCompilerFilm;
}

/**
 * Compile independent declarations in one host session.
 *
 * Start with an empty module. Each edit copies its inputs and returns whether
 * the module changed. What is wrong with one declaration is told and leaves the others
 * alone; its last accepted form stays. Prepared readers stay usable.
 * Edits after close or a compiler bundle change return a stale finding.
 * Report independent errors in input order at the first failing stage.
 * A missing reference prevents only reads that depend on it.
 *
 * Each family registers its queries on first operation access. Single-use declarations
 * resolve against this module without changing it. Close the session after use.
 */
export class AutoMovieCompiler extends AutoMovieCompilerModule {
  private families: IFamilies = {};

  public constructor(props: AutoMovieCompiler.IProps = {}) {
    super(props, createSession);
  }

  /**
   * Build independent declarations in ascending index order without opening a session.
   *
   * Reject an invalid count or either invalid inclusive bound before calling the
   * builder. A zero count in range succeeds with an empty collection.
   */
  public static readonly collection: IAutoMovieCompilerCollection = collection;

  /**
   * Measure one job experiment including nested jobs using the same trial.
   *
   * Overrides may tighten the research ceilings. An invalid allowance throws
   * before dispatch. Observation records overruns without truncating results.
   * In bounded mode a breach stops new work at a safe boundary. Jobs return
   * a finding and direct synchronous requests throw before accepting a partial answer.
   */
  public static readonly createJobTrial: typeof createJobTrial = createJobTrial;

  /**
   * Read the concrete names of grouped garment pieces, runs and ports before cutting.
   * Independent contributions remain available alongside any count findings.
   */
  public static expandGarmentGroups(
    input: IAutoMovieGarmentDeclaration.IGroupBody,
  ): IAutoMovieResult<IAutoMovieGarmentDeclaration.IGroupBody, IAutoMovieCompilerFinding> {
    // Blocks can also carry limits for the later cut. A names-only request
    // ends here, so it must report its own rejected counts.
    const { limits: _limits, ...body }: IAutoMovieGarmentDeclaration.IGroupBody &
      Pick<IAutoMovieGarmentDeclaration, "limits"> = input;
    const result = AutoMovieGeometryModel.expandGarmentGroups(body);
    if (result.success && !result.warnings) return result;
    const beside = result.warnings ? { warnings: result.warnings.map(publish) } : {};
    return result.success
      ? { success: true, value: result.value, ...beside }
      : { success: false, value: result.value, errors: result.errors.map(publish), ...beside };

    function publish(entry: IAutoMovieCompilerFinding): IAutoMovieCompilerFinding {
      return {
        ...entry, path: renderPath(entry.segments),
        ...(entry.causes && { causes: entry.causes.map(publish) }),
      };
    }
  }

  /**
   * Create a caller-owned bounded store that shares pure invariant query answers
   * (`edges.length === 0`) across compiler sessions until `close()` releases them.
   *
   * Defaults to 256 MiB (`2^28` bytes, one quarter of the `2^30`-byte default single-session
   * capacity). An entry that does not fit into what is left of `capacity` is not stored and leaves
   * the others untouched; `capacity: 0` disables retention.
   */
  public static createSharedStore(
    props?: IAutoMovieCompilerSharedStore.IProps,
  ): IAutoMovieCompilerSharedStore {
    return createSharedStore(props);
  }

  /**
   * Address the result of a job by its name, its input identity and the SDK that makes it.
   *
   * Delegates to `AutoMovieGeometryPlainContentOperations.digestPlainContent` over the
   * ordered tuple `[name, sdkIdentity, identity]`.
   */
  public static jobAddress(
    name: string,
    identity: string,
    sdkIdentity: string,
  ): string {
    return jobAddress(name, identity, sdkIdentity);
  }

  /**
   * Judge whether everything that a film declares about its movement holds in what is played:
   * demands, contacts, holds, supports, distances, the limits of the rigs, unsettled meeting
   * rounds (`report.rounds`), and jumps of a place, a turn or a rate that nothing states, for
   * bodies of every kind.
   *
   * It reads the results of `staging.compile` and measures nothing again. A miss fails, what
   * nobody could decide or test (including exhausted meeting rounds) is unverified, and only
   * what holds passes. An empty list has no failed or unverified items and returns `passed`
   * with `items: []`. A wish is not judged.
   *
   * @param compiled The result of each staging that the film plays.
   */
  public static audit(
    compiled: readonly IAutoMovieResult<
      IAutoMovieStagingCompilation,
      IAutoMovieCompilerFinding,
      IAutoMovieStagingCompilation | null
    >[],
  ): IAutoMovieStagingAudit {
    return auditStagings(compiled);
  }

  /**
   * Write a finding as text for a console or a report: the place in the source and in the
   * declaration (or segment path such as byte offsets when `path` is empty), what is wrong,
   * what was expected, how to correct it, which values are accepted, and what caused it.
   */
  public static describe(finding: IAutoMovieError): string {
    return describeFinding(finding);
  }

  /**
   * Compute the canonical SHA-256 digest of plain compiler data, preserving -0 and typed
   * arrays. Delegates to `AutoMovieGeometryPlainContentOperations.digestPlainContent`.
   */
  public static digest(value: unknown): string {
    return digestContent(value);
  }

  /**
   * Encode plain compiler data into canonical framed binary bytes, preserving -0 and typed
   * arrays, and returning an isolated copy. Delegates to
   * `AutoMovieGeometryPlainContentOperations.encodePlainContent`.
   */
  public static encode(value: unknown): Uint8Array {
    return AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes.slice();
  }

  /**
   * Decode canonical framed binary bytes produced by `AutoMovieCompiler.encode`.
   *
   * Delegates to `AutoMovieGeometryPlainContentOperations.decodePlainContent`. Callers must
   * verify byte integrity beforehand (for example with `AutoMovieCompiler.digest` or
   * `AutoMovieCompilerMotionLoading.load`), because raw framing carries no checksum:
   * truncated input, invalid lengths and trailing bytes throw `RangeError`, unknown value
   * tags or buffer kinds throw `TypeError`, and an unchecked bit flip inside a scalar
   * payload decodes to the altered scalar.
   */
  public static decode(bytes: Uint8Array): unknown {
    return AutoMovieGeometryPlainContentOperations.decodePlainContent(bytes);
  }

  /**
   * Return the operations of film that read their input alone: the clock, camera and
   * inspection helpers (`crop`, `pinhole`, `keypoints`, `occlusion`, `boundary`), lighting,
   * buildup and attention measures, playback with its audio, sound/schedule/events on a
   * retained production reader, loudness/lip-sync measures (`createLoudnessMeter`,
   * `lipSyncLimits`), and delivery plans (`simplifySurfaceMotion`, `placeSurfaceSwitch`,
   * `holdDeliveryClip`, `shareSurfaceTolerance`). No compiler session is created and no
   * film query is registered.
   */
  public static statelessFilm(): ReturnType<typeof statelessFilm> {
    return statelessFilm();
  }

  /**
   * Return the operations of motion that read their input alone (`audit.inspection`,
   * `physics`, face/rig/fluid/effect readers). No compiler session is created and no query
   * is registered.
   */
  public static statelessMotion(): IAutoMovieCompilerMotion {
    return statelessMotion();
  }

  /**
   * Rebuild on a source change and reload only if the emitted bytes changed.
   *
   * Returns a `storage` finding at `$.bundle` when `build` throws or emits zero bytes.
   */
  public static refresh(
    identity: string,
    build: () => Promise<Uint8Array>,
    previous?: IAutoMovieCompilerBundle,
  ): Promise<IAutoMovieResult<IAutoMovieCompilerBundle, IAutoMovieCompilerFinding<"storage">, null>> {
    return refresh(identity, build, previous);
  }

  /** Request static geometry, anatomy and rig data. */
  public get model(): AutoMovieCompilerModel {
    this.families.model ??= new AutoMovieCompilerModel(this);
    return this.families.model;
  }

  /** Register, pose, stage and inspect reusable part-model declarations. */
  public get parts(): IAutoMovieCompilerParts {
    return this.services.parts;
  }

  /** Resolve placements and their spatial relationships. */
  public get environment(): AutoMovieCompilerEnvironment {
    this.families.environment ??= new AutoMovieCompilerEnvironment(this);
    return this.families.environment;
  }

  /** Read faces, rigs, fluids, effects and cloth, and measure what is displayed. */
  public get motion(): AutoMovieCompilerMotion {
    this.families.motion ??= new AutoMovieCompilerMotion(this);
    return this.families.motion;
  }

  /** Compile stagings into the motion that is played. */
  public get staging(): AutoMovieCompilerStaging {
    this.families.staging ??= new AutoMovieCompilerStaging(this);
    return this.families.staging;
  }

  /** Prepare shots, edits and delivery plans. */
  public get film(): AutoMovieCompilerFilm {
    this.families.film ??= new AutoMovieCompilerFilm(this);
    return this.families.film;
  }

  /**
   * Close the session where the scope of its declaration ends.
   *
   * @example
   *   using compiler = new AutoMovieCompiler();
   */
  public [Symbol.dispose](): void {
    this.close();
  }

  /**
   * Return an isolated view of another entry without changing this view.
   *
   * Closing the returned entry view (directly or via `using`) closes only that view and
   * leaves the root session and every other entry view open.
   */
  public open(entry: string): this {
    const opened: this = this.openEntry(entry);
    opened.families = {};
    return opened;
  }
}

export declare namespace AutoMovieCompiler {
  /** Omit for ordinary in-memory use. */
  export interface IProps {
    /**
     * Most bytes of answers kept between requests. An answer goes earlier with the
     * declaration or the answer that it belongs to. Zero keeps none. When they do not fit,
     * only those of the last request stay, and the others are made again when asked for.
     *
     * @default 1073741824
     * @minimum 0
     */
    readonly capacity?: number;

    /**
     * Supply the current bundle identity for live reload and persistence.
     *
     * A changed identity invalidates pins and cached bindings. Prepared readers
     * retain their data. Omission fixes one bundle for the session.
     */
    readonly identity?: (entry: string) => IAutoMovieCompilerStorage.IIdentity;

    /**
     * Generators beside those of persons and garments, each with the kinds of
     * declaration that it makes a body of.
     */
    readonly generators?: readonly IAutoMovieCompilerGenerator[];

    /**
     * Immutable implementations for model providers. Supply the same
     * implementations to each process that compiles a selected revision.
     * Their provider resolves only the choices made by each declaration.
     */
    readonly modelFactories?: Parameters<typeof modelProviders>[1];

    /**
     * Optional open registry of additional environment content kinds resolved in O(1)
     * per entry alongside the built-in kinds (#8827).
     *
     * Snapshotted when the session opens; distinct implementations under the same kind
     * name partition shared-store entries so changed registrations never reuse stale layouts.
     */
    readonly environmentKinds?: Parameters<typeof AutoMovieGeometryEnvironment.install>[3];

    /**
     * Optional caller-owned bounded store that shares pure invariant query answers
     * (`edges.length === 0`) across compiler sessions.
     */
    readonly shared?: IAutoMovieCompilerSharedStore;

    /** Observe work independently of authored events. Omit for no telemetry. */
    readonly observe?: IAutoMovieCompilerExecution.Observe;

    /**
     * Optional host-kept results of named stages, which a query may run through.
     * It must answer what the stage would answer. A session with
     * `modelFactories`, `generators` or `environmentKinds` offers its queries none.
     */
    readonly keep?: IAutoMovieCompilerQueryContext["keep"];

    /**
     * Optional trial for the caller's current operation. A synchronous request
     * takes it once and shares it with its nested queries. A job can supply
     * its own trial. Omit this to perform no experiment accounting.
     */
    readonly trial?: () => IAutoMovieCompilerJobRequest.ITrial | undefined;

    /**
     * Optional host-supplied non-throwing internal-slot brand checks (for example
     * `node:util`'s `types`). Omit in browser environments without host brand tests.
     */
    readonly brands?: IBrands;

    /**
     * Optional aggregate admission bounds for concurrent independent `runJob` cohorts.
     *
     * Joined overlapping requests for the same address share one slot and byte reservation.
     * Omit for unbounded job admission.
     */
    readonly jobs?: IJobLimits;
  }

  /** Aggregate concurrency and reserved-byte bounds for `runJob`. */
  export interface IJobLimits {
    /**
     * Maximum number of independent job cohorts active simultaneously.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly concurrency?: number;

    /**
     * Maximum aggregate reserved `maximumBytes` across active independent job cohorts.
     * The same limit separately bounds private verification copies until their
     * verifiers settle, including after cancellation. A copy that cannot fit
     * is refused with a result finding. Callers own their returned bytes.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly maximumBytes?: number;
  }

  /** Host-supplied non-throwing internal-slot brand checks. */
  export interface IBrands {
    isMap(item: object): boolean;
    isSet(item: object): boolean;
    isAnyArrayBuffer(item: object): boolean;
    isArrayBuffer?(item: object): boolean;
    isSharedArrayBuffer?(item: object): boolean;
  }
}
