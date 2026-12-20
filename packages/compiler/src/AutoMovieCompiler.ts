import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDatabase } from "./internal/database";
import type {
  IAutoMovieCompilerAdoption,
  IAutoMovieCompilerBundle,
  IAutoMovieCompilerEdit,
  IAutoMovieCompilerExecution,
  IAutoMovieCompilerPin,
  IAutoMovieCompilerSkinRequest,
  IAutoMovieCompilerStorage,
} from "./session";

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

  /** Rebuild on a source change. Reload only if the emitted bytes changed. */
  public static refresh(
    identity: string,
    build: () => Promise<Uint8Array>,
    previous?: IAutoMovieCompilerBundle,
  ): Promise<IAutoMovieResult<IAutoMovieCompilerBundle, IAutoMovieCompilerFinding<"storage">, null>>;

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
  public pin(): IAutoMovieCompilerPin;

  /** Verify and share a skin preparation. Each caller owns its returned bytes. */
  public prepareSkin(
    request: IAutoMovieCompilerSkinRequest,
  ): Promise<IAutoMovieResult<
    IAutoMovieModelProducts.ISkinArchive,
    IAutoMovieCompilerFinding<"build" | "spawn" | "timeout" | "exit" | "report" | "storage" | "stale" | "archive">,
    null
  >>;

  /**
   * Restore or rebuild a product for the current entry.
   *
   * Requires an identity provider. Missing or corrupt bytes cause a rebuild.
   * An edit, close or bundle change during storage work yields a stale finding.
   * Adopt verified bytes only if the source and bundle still match at adoption.
   * Admit user-authored takes through the film service.
   */
  public archive(
    target: IAutoMovieCompilerSelection<"skin" | "performance">,
    storage: IAutoMovieCompilerStorage,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieCompilerAdoption,
      IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale" | "storage">,
      null
    >
  >;

  /** Release database storage. Already prepared readers retain their data. */
  public close(): void;
}

export declare namespace AutoMovieCompiler {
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
    readonly observe?: (event: IAutoMovieCompilerExecution) => void;
  }
}
