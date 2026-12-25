import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSharedStore,
  IAutoMovieError,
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
import { describeFinding } from "./internal/diagnostics";
import { jobAddress } from "./internal/job/jobAddress";
import { createSharedStore } from "./internal/records/createSharedStore";
import { AutoMovieCompilerModule } from "./internal/session";
import type {
  IAutoMovieCompilerBundle,
  IAutoMovieCompilerExecution,
  IAutoMovieCompilerGenerator,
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
    super(props);
  }

  /**
   * Create a caller-owned bounded store that shares pure invariant query answers
   * across compiler sessions. Release retained memory with `close()`.
   */
  public static createSharedStore(
    props?: IAutoMovieCompilerSharedStore.IProps,
  ): IAutoMovieCompilerSharedStore {
    return createSharedStore(props);
  }

  /** Address the result of a job by its name, its input identity and the SDK that makes it. */
  public static jobAddress(
    name: string,
    identity: string,
    sdkIdentity: string,
  ): string {
    return jobAddress(name, identity, sdkIdentity);
  }

  /**
   * Judge whether everything that a film declares about its movement holds in what is played:
   * demands, contacts, holds, supports, distances, the limits of the rigs, and jumps of a
   * place, a turn or a rate that nothing states, for bodies of every kind.
   *
   * It reads the results of `staging.compile` and measures nothing again. A miss fails, what
   * nobody could decide or test is unverified, and only what holds passes. A wish is not
   * judged.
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
   * declaration, what is wrong, what was expected, how to correct it, which values are
   * accepted, and what caused it.
   */
  public static describe(finding: IAutoMovieError): string {
    return describeFinding(finding);
  }

  /** Compute the canonical SHA-256 digest of plain compiler data, preserving -0 and typed arrays. */
  public static digest(value: unknown): string {
    return Plain.digestPlainContent(value);
  }

  /** Encode plain compiler data into canonical framed binary bytes, preserving -0 and typed arrays. */
  public static encode(value: unknown): Uint8Array {
    return Plain.encodePlainContent(value).bytes.slice();
  }

  /** Decode bytes produced by `AutoMovieCompiler.encode`. */
  public static decode(bytes: Uint8Array): unknown {
    return Plain.decodePlainContent(bytes);
  }

  /** Rebuild on a source change. Reload only if the emitted bytes changed. */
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

  /** Return a view of another entry without changing this view. */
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
     * Bytes of answers kept between requests. Zero keeps none, and infinity all of
     * them until the session closes. What does not fit is made again when it is asked for.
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
     * Optional caller-owned bounded store that shares pure invariant query answers
     * (`edges.length === 0`) across compiler sessions.
     */
    readonly shared?: IAutoMovieCompilerSharedStore;

    /** Observe work independently of authored events. Omit for no telemetry. */
    readonly observe?: IAutoMovieCompilerExecution.Observe;
  }
}
