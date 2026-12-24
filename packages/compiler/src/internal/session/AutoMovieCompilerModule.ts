import type {
  AutoMovieCompilerFindingKind,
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
import type { ISession } from "./ISession";
import type { IView } from "./IView";
import { createSession } from "./createSession";
import { productionServices } from "./productionServices";

/** One editable declaration module, shared by all views of an entry. */
export abstract class AutoMovieCompilerModule {
  private readonly session: ISession;
  private readonly entry: string;
  private readonly binding: IView;
  private readonly owned: boolean;

  protected constructor(
    props: AutoMovieCompiler.IProps | AutoMovieCompilerModule,
  ) {
    if (props instanceof AutoMovieCompilerModule) {
      this.session = props.session;
      this.entry = props.entry;
      this.binding = props.binding;
      this.owned = false;
    } else {
      this.session = createSession(props, productionServices);
      this.entry = "";
      this.binding = this.session.open(this.entry);
      this.owned = true;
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
    return this.session.database.submit(this.entry, nodes);
  }

  /** Return a view of another entry without changing this view. */
  protected openEntry(entry: string): this {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this, {
      entry,
      binding: this.session.open(entry),
    });
  }

  /** Retain this source across edits. Release after multi-request work. */
  public pin(): IAutoMovieCompilerPin {
    return this.session.pin(this.entry);
  }

  /** Make a heavy result outside the session, or take it from the store. Each caller owns its bytes. */
  public runJob(
    request: IAutoMovieCompilerJobRequest,
  ): Promise<IAutoMovieResult<
    IAutoMovieCompilerJobRequest.IResult,
    IAutoMovieCompilerFinding<IAutoMovieCompilerJobRequest.FindingKind>,
    null
  >> {
    return this.session.runJob(this.entry, request);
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
    return this.session.keep(this.entry, request, storage);
  }

  /**
   * Close a standalone session, including its entry views.
   *
   * A family borrowed from a compiler leaves its session open. Already
   * prepared readers retain their data.
   */
  public close(): void {
    if (this.owned) this.session.database.close();
  }
}
