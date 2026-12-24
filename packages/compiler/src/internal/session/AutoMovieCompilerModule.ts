import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type {
  IAutoMovieCompilerAdoption,
  IAutoMovieCompilerEdit,
  IAutoMovieCompilerPin,
  IAutoMovieCompilerSkinRequest,
  IAutoMovieCompilerStorage,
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

  protected constructor(props: AutoMovieCompiler.IProps | AutoMovieCompilerModule) {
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

  protected get services(): Omit<IAutoMovieCompilerPin, "release"> {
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
      entry, binding: this.session.open(entry),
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
    return this.session.archive(this.entry, this.binding, target, storage);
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
