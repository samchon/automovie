import type { AutoMovieCompiler } from "../AutoMovieCompiler";
import { AutoMovieCompilerModule } from "../internal/session/AutoMovieCompilerModule";
import { composeSession } from "../internal/session/composeSession";
import { coreProviders } from "../internal/session/coreProviders";
import type { IAutoMovieCompilerFamilies } from "../session";

/**
 * Open the standard session with only general model providers and caller generators.
 *
 * Import `AutoMovieCompilerCore` from `@automovie/compiler`. Use
 * `AutoMovieCompiler` when the session needs built-in figure support.
 */
export class AutoMovieCompilerCore extends AutoMovieCompilerModule {
  public constructor(props: Omit<AutoMovieCompiler.IProps, "modelFactories"> = {}) {
    super(props, (settings, services) =>
      composeSession(settings, services, (open) => coreProviders(open)));
  }

  /** Read families lazily, all against this view's declarations. */
  public get families(): IAutoMovieCompilerFamilies {
    return this.services;
  }

  public get model(): IAutoMovieCompilerFamilies["model"] {
    return this.services.model;
  }

  public get parts(): IAutoMovieCompilerFamilies["parts"] {
    return this.services.parts;
  }

  public open(entry: string): this {
    return this.openEntry(entry);
  }

  public [Symbol.dispose](): void {
    this.close();
  }
}
