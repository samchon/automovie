import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerScope,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "./IAutoMovieCompilerEdit";
import type { IAutoMovieCompilerStorage } from "./IAutoMovieCompilerStorage";
import type { IAutoMovieCompilerEnvironment } from "./environment";
import type { IAutoMovieCompilerFilm } from "./film";
import type { IDatabase } from "./internal/database";
import type { IAutoMovieCompilerModel } from "./model";
import type { IAutoMovieCompilerMotion } from "./motion";

/**
 * Compile independent declarations in one host session.
 *
 * Start with an empty module. Each edit copies its inputs and returns whether
 * the module changed. A refusal leaves the previous module and readers usable.
 * Report independent errors in input order at the first failing stage.
 * A missing reference prevents only reads that depend on it.
 *
 * Each family registers its queries on first access. Single-use declarations
 * resolve against this module without changing it. Close the session after use.
 */
export declare class AutoMovieCompiler {
  private readonly database: IDatabase;

  public constructor(props?: AutoMovieCompiler.IProps);

  /** Request static geometry, anatomy and rig data. */
  public get model(): IAutoMovieCompilerModel;

  /** Resolve placements and their spatial relationships. */
  public get environment(): IAutoMovieCompilerEnvironment;

  /** Compose and sample performances without a camera or edit. */
  public get motion(): IAutoMovieCompilerMotion;

  /** Prepare shots, edits and delivery plans. */
  public get film(): IAutoMovieCompilerFilm;

  /** Append one declaration. A duplicate refuses with both locations. */
  public add(
    node: IAutoMovieDeclaration,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null>;

  /** Replace an existing root in place. A missing target refuses. */
  public update(
    node: IAutoMovieDeclaration,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null>;

  /** Remove exactly this root. A missing target refuses. */
  public remove(
    type: IAutoMovieDeclaration["type"],
    id: string,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null>;

  /** Commit disjoint changes together. Omitted roots remain in place. */
  public edit(
    change: IAutoMovieCompilerEdit,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null>;

  /** Submit the entire ordered forest. Omitted roots disappear. Empty clears it. */
  public replace(
    nodes: readonly IAutoMovieDeclaration[],
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null>;

  /** Return a view of another entry without changing this view. */
  public open(entry: string): this;

  /** Retain this source across edits. Release after multi-request work. */
  public pin(): AutoMovieCompiler.IPin;

  /**
   * Restore or rebuild a product for the current entry.
   *
   * Requires an identity provider. Missing or corrupt bytes cause a rebuild.
   * An edit, close or bundle change during storage work yields a stale finding.
   * Adopt verified bytes only if the source and bundle still match at adoption.
   * Admit user-authored takes through the film service.
   */
  public archive(
    target: AutoMovieCompiler.IArchive,
    storage: IAutoMovieCompilerStorage,
  ): Promise<
    IAutoMovieResult<
      AutoMovieCompiler.IAdoption,
      IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale" | "storage">,
      null
    >
  >;

  /** Release database storage. Already prepared readers retain their data. */
  public close(): void;
}

export declare namespace AutoMovieCompiler {
  export interface IAdoption {
    readonly type: "restored" | "rebuilt";

    /** Immutable address of the verified bytes adopted by this entry. */
    readonly address: string;

    /**
     * Verified payload size in bytes.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly size: number;
  }

  export interface IArchive extends IAutoMovieCompilerScope {
    readonly type: "skin" | "performance";
    readonly id: string;
  }

  /** Omit for ordinary in-memory use. */
  export interface IProps {
    /**
     * Retained memo capacity in bytes. Zero disables retention across requests.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly capacity?: number;

    /**
     * Supply the current bundle identity for live reload and persistence.
     *
     * A changed identity invalidates pins and cached bindings. Prepared readers
     * retain their data. Omission fixes one bundle for the session.
     */
    readonly identity?: (entry: string) => IAutoMovieCompilerStorage.IIdentity;

    /** Observe work independently of authored events. Omit for no telemetry. */
    readonly observe?: (event: AutoMovieCompiler.IExecution) => void;
  }

  export interface IExecution {
    readonly type: "execute" | "reuse" | "verify" | "evict" | "service";
    readonly name: string;
    readonly entry: string;

    /** Only placement-sensitive operations have an occurrence. */
    readonly occurrence?: IAutoMovieCompilerRegistry.IOccurrence;

    /**
     * Committed changes within this entry. An unchanged edit advances nothing.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly revision: number;
  }

  /**
   * Hold one source snapshot across a group of reads.
   *
   * Release it after success, refusal or cancellation. Later requests on
   * this pin return a stale finding. Earlier readers retain their data.
   */
  export interface IPin extends Pick<AutoMovieCompiler, "model" | "environment" | "motion" | "film"> {
    release(): void;
  }
}
