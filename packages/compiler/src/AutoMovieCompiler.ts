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

import { refresh } from "./internal/bundle/refresh";
import { createSession, type ISession, type IView } from "./internal/session";
import { productionServices } from "./internal/session/productionServices";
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
 * Edits after close or a compiler bundle change return a stale finding.
 * Report independent errors in input order at the first failing stage.
 * A missing reference prevents only reads that depend on it.
 *
 * Each family registers its queries on first access. Single-use declarations
 * resolve against this module without changing it. Close the session after use.
 */
export class AutoMovieCompiler {
  private readonly session: ISession;
  private readonly entry: string = "";
  private readonly view: IView;

  public constructor(props: AutoMovieCompiler.IProps = {}) {
    this.session = createSession(props, productionServices);
    this.view = this.session.open(this.entry);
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
  public get model(): IAutoMovieCompilerModel {
    return this.view.model;
  }

  /** Resolve placements and their spatial relationships. */
  public get environment(): IAutoMovieCompilerEnvironment {
    return this.view.environment;
  }

  /** Compose and sample performances without a camera or edit. */
  public get motion(): IAutoMovieCompilerMotion {
    return this.view.motion;
  }

  /** Prepare shots, edits and delivery plans. */
  public get film(): IAutoMovieCompilerFilm {
    return this.view.film;
  }

  /** Append one declaration. A duplicate refuses with both locations. */
  public add(
    node: IAutoMovieDeclaration,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, null> {
    return this.edit({ add: [node] });
  }

  /** Replace an existing root in place. A missing target refuses. */
  public update(
    node: IAutoMovieDeclaration,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, null> {
    return this.edit({ update: [node] });
  }

  /** Remove exactly this root. A missing target refuses. */
  public remove(
    type: IAutoMovieDeclaration["type"],
    id: string,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, null> {
    return this.edit({ remove: [{ type, id }] });
  }

  /** Commit disjoint changes together. Omitted roots remain in place. */
  public edit(
    change: IAutoMovieCompilerEdit,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, null> {
    return this.session.database.submit(this.entry, change);
  }

  /** Submit the entire ordered forest. Omitted roots disappear. Empty clears it. */
  public replace(
    nodes: readonly IAutoMovieDeclaration[],
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, null> {
    return this.session.database.submit(this.entry, nodes);
  }

  /** Return a view of another entry without changing this view. */
  public open(entry: string): this {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this, {
      entry, view: this.session.open(entry),
    });
  }

  /** Retain this source across edits. Release after multi-request work. */
  public pin(): IAutoMovieCompilerPin {
    return this.session.pin(this.entry);
  }

  /** Verify and share a skin preparation. Each caller owns its returned bytes. */
  public prepareSkin(
    request: IAutoMovieCompilerSkinRequest,
  ): Promise<IAutoMovieResult<
    IAutoMovieModelProducts.ISkinArchive,
    IAutoMovieCompilerFinding<"build" | "spawn" | "timeout" | "exit" | "report" | "storage" | "stale" | "archive">,
    null
  >> {
    return this.session.prepareSkin(this.entry, request);
  }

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
      IAutoMovieCompilerMotion.IFinding,
      null
    >
  > {
    return this.session.archive(this.entry, this.view, target, storage);
  }

  /** Release database storage. Already prepared readers retain their data. */
  public close(): void {
    this.session.database.close();
  }
}

export declare namespace AutoMovieCompiler {
  /** Omit for ordinary in-memory use. */
  export interface IProps {
    /**
     * Retained memo capacity in bytes. Zero disables retention across requests.
     *
     * @type uint64
     * @maximum 9007199254740991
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
