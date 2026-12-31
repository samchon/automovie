import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerStorage,
  IAutoMovieDeclaration,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerEdit,
  IAutoMovieCompilerFamilies,
  IAutoMovieCompilerJobRequest,
  IAutoMovieCompilerKeepRequest,
  IAutoMovieCompilerPin,
} from "../../session";
import { finding } from "../diagnostics/finding";
import type { ISession } from "./ISession";
import type { IView } from "./IView";
import type { createSession } from "./createSession";
import { productionServices } from "./productionServices";

/** One editable declaration module, shared by all views of an entry. */
export abstract class AutoMovieCompilerModule {
  private readonly session: ISession;
  private readonly entry: string;
  private readonly binding: IView;
  private readonly viewKind: "root" | "entry" | "family";
  private readonly viewState: IViewState;

  protected constructor(
    props: AutoMovieCompiler.IProps | AutoMovieCompilerModule,
    start: typeof createSession,
  ) {
    if (props instanceof AutoMovieCompilerModule) {
      this.session = props.session;
      this.entry = props.entry;
      this.binding = props.binding;
      this.viewKind = "family";
      this.viewState = props.viewState;
    } else {
      this.session = start(props, productionServices);
      this.entry = "";
      this.binding = this.session.open(this.entry);
      this.viewKind = "root";
      this.viewState = { closed: false };
    }
  }

  protected get services(): IAutoMovieCompilerFamilies {
    return this.binding;
  }

  /** Append one declaration. Of a duplicate the first one stays, and both locations are told. */
  public add(
    node: IAutoMovieDeclaration,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, boolean | null> {
    return this.edit({ add: [node] });
  }

  /** Replace an existing root in place. A missing target is told and changes nothing. */
  public update(
    node: IAutoMovieDeclaration,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, boolean | null> {
    return this.edit({ update: [node] });
  }

  /** Remove exactly this root. A missing target is told and changes nothing. */
  public remove(
    type: IAutoMovieDeclaration["type"],
    id: string,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, boolean | null> {
    return this.edit({ remove: [{ type, id }] });
  }

  /** Commit disjoint changes together. Omitted roots remain in place, and a change with an error is left out. */
  public edit(
    change: IAutoMovieCompilerEdit,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, boolean | null> {
    if (this.viewState.closed) return this.staleEdit();
    return this.session.database.submit(this.entry, change);
  }

  /**
   * Submit the entire ordered forest. Omitted roots disappear. Empty clears it.
   *
   * A declaration with an error is left out, or stays as it was accepted before, and
   * the others are taken.
   */
  public replace(
    nodes: readonly IAutoMovieDeclaration[],
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, boolean | null> {
    if (this.viewState.closed) return this.staleEdit();
    return this.session.database.submit(this.entry, nodes);
  }

  /**
   * Return an isolated view of another entry without changing this view.
   *
   * Closing the returned entry view closes only that view and leaves the root session
   * and every other entry view open.
   */
  protected openEntry(entry: string): this {
    const viewState: IViewState = { closed: this.viewState.closed };
    const binding: IView = this.session.open(entry, () => viewState.closed);
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this, {
      entry,
      binding,
      viewKind: "entry",
      viewState,
    });
  }

  /**
   * Observe every declaration read and compiled query dependency touched while
   * running `operation` against this session view, without re-evaluating cached
   * queries or re-serializing declarations.
   *
   * Returns `complete: false, digest: null` when this view is closed or when
   * any unversioned custom provider or stale source is observed.
   */
  public trace<Value>(operation: () => Value): {
    readonly value: Value;
    readonly dependency: IAutoMovieCompilerDependency;
  } {
    return this.binding.trace!(() => operation());
  }

  /** Retain this source across edits. Release after multi-request work. */
  public pin(): IAutoMovieCompilerPin {
    const pinned: IAutoMovieCompilerPin = this.session.pin(this.entry);
    if (this.viewState.closed) pinned.release();
    return pinned;
  }

  /** Make a heavy result outside the session, or take it from the store. Each caller owns its bytes. */
  public runJob(
    request: IAutoMovieCompilerJobRequest,
  ): Promise<IAutoMovieResult<
    IAutoMovieCompilerJobRequest.IResult,
    IAutoMovieCompilerFinding<IAutoMovieCompilerJobRequest.FindingKind>,
    null
  >> {
    if (this.viewState.closed)
      return Promise.resolve({
        success: false,
        value: null,
        errors: [this.staleFinding()],
      });
    return this.session.runJob(
      this.entry, request, (this.viewState.jobs ??= new AbortController()).signal,
    );
  }

  /**
   * Take a compiled result from what an earlier process stored, or compile and store it.
   *
   * It serves every family alike: a model, an environment, a staging or a film. What was
   * stored is used only where everything that it read in the declarations is equal today.
   * Damaged or missing bytes cause a compile. When the storage fails, or the session has
   * no identity, the result still comes, with a warning. A result that is not all as
   * declared is stored with its findings and brings them again. An edit during the work
   * gives a `stale` finding.
   *
   * @example
   *   const kept = await compiler.keepResult(
   *     { key: ["environment", "yard"], run: () => compiler.environment.compile("yard") },
   *     storage,
   *   );
   */
  public keepResult<Value, Finding extends IAutoMovieError, Fallback>(
    request: IAutoMovieCompilerKeepRequest<Value, Finding, Fallback>,
    storage: IAutoMovieCompilerStorage,
  ): Promise<IAutoMovieResult<
    IAutoMovieCompilerKeepRequest.IKept<Value>,
    Finding | IAutoMovieCompilerFinding<IAutoMovieCompilerKeepRequest.FindingKind>,
    IAutoMovieCompilerKeepRequest.IKept<NonNullable<Fallback>> | null
  >> {
    if (this.viewState.closed)
      return Promise.resolve({
        success: false,
        value: null,
        errors: [this.staleFinding()],
      });
    return this.session.keep(this.entry, request, storage, this.viewState);
  }

  /**
   * Close this view.
   *
   * Closing a standalone root session closes the session and all of its entry views.
   * Closing an entry view returned by `open()` closes only that entry view and leaves
   * the root session and other entry views open. A family borrowed from a compiler
   * leaves its session open. Already prepared readers retain their data.
   */
  public close(): void {
    if (this.viewKind === "root") {
      // An active request refuses closure. Leave its live view usable in that case.
      this.session.database.close();
      this.viewState.closed = true;
    } else if (this.viewKind === "entry") {
      this.viewState.closed = true;
      this.viewState.jobs?.abort();
    }
  }

  private staleEdit(): IAutoMovieResult<
    boolean,
    IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">,
    boolean | null
  > {
    return {
      success: false,
      value: null,
      errors: [this.staleFinding()],
    };
  }

  private staleFinding(): IAutoMovieCompilerFinding<"stale"> {
    return finding(
      "stale",
      [],
      [],
      this.entry,
      "An open compiler entry view",
      "This entry view was closed.",
      "Open a fresh entry view from a live compiler session.",
    );
  }
}

/** Borrowed families share the entry's lifetime. Each opened entry has its own. */
interface IViewState {
  closed: boolean;
  jobs?: AbortController;
}
