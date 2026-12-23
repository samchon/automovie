import type { IViteConfigLoader } from "../internal/page/IViteConfigLoader";
import { findProductionViteConfig } from "../internal/page/findProductionViteConfig";
import { planProductionPageViteConfig } from "../internal/page/planProductionPageViteConfig";
import { writeProductionModulePage } from "../internal/page/writeProductionModulePage";
import { loadProductionDependency } from "../internal/production/imports/loadProductionDependency";

/** Public operations for generated pages inside a production. */
export namespace AutoMovieHostProductionPage {
  /** Inputs for writing the generated page files. */
  export interface IWriteProps {
    /** Production directory used to resolve the page's files. */
    root: string;

    /** Path of the subject module, relative to `root` or absolute. */
    module: string;

    /** Short page name: the page folder's name and its entries' prefix. */
    kind: string;

    /** The page's `<title>` text. */
    title: string;

    /** The body's markup before the script. */
    body: string;

    /** Write the page's script from the module's import specifier. */
    script: (specifier: string) => string;
  }

  /** Production paths shared by page writing and Vite configuration. */
  export interface IPageConfig {
    /**
     * The page kind's folder, the root it is served from. It stays the same
     * across runs, so Vite's dependency cache inside it stays valid.
     */
    folder: string;

    /** This run's HTML entry, a file name inside `folder`. */
    entry: string;

    /**
     * The production's Vite config file, under any name Vite searches, or
     * `false` when it has none.
     */
    configFile: string | false;

    /** The production's `public` folder, or `false` when it has none. */
    publicDir: string | false;
  }

  /** A written production page and its cleanup operation. */
  export interface IWrittenPage extends IPageConfig {
    /** This run's module script that the entry loads, a file name inside `folder`. */
    entryScript: string;

    /** Delete this run's entry files, keeping the folder and its cache. */
    remove: () => void;
  }

  /** The page's dependency-scanner options. */
  export interface IDependencyScan {
    /** This run's HTML entry, relative to its root. */
    entries: string[];
  }

  /** The packages Vite resolves from the page root for every importer. */
  export interface IResolveOptions {
    /** Three when it is available from the page root. */
    dedupe: string[];
  }

  /** Vite configuration shared by the draw and inspector page servers. */
  export interface IViteConfig {
    /** The page's folder. */
    root: string;

    /** The production's configuration file, or `false`. */
    configFile: string | false;

    /** The production's public folder, or `false`. */
    publicDir: string | false;

    /** Only warnings and errors. */
    logLevel: "warn";

    /** Keep earlier output on screen. */
    clearScreen: false;

    /**
     * The page kind's own dependency cache. Vite's default, the production's
     * `node_modules/.vite`, would be shared by page kinds with different roots,
     * and each would invalidate the other's.
     */
    cacheDir: string;

    /** Package resolution shared by the SDK and the production. */
    resolve: IResolveOptions;

    /** The dependency scanner's entry. */
    optimizeDeps: IDependencyScan;
  }

  /** How Vite bundles the CommonJS modules a page imports. */
  export interface ICommonjsOptions {
    /** Wrap every CommonJS module, so a require cycle initializes lazily. */
    strictRequires: true;
  }

  /** Bundling options every AutoMovie page build takes. */
  export interface IBuildOptions {
    /** The JavaScript the bundle is written for. */
    target: "es2022";

    /** The CommonJS handling `@automovie/human`'s require cycle needs. */
    commonjsOptions: ICommonjsOptions;
  }

  /**
   * Write the page files and return the production paths and cleanup method.
   *
   * The production's own Vite finds the configuration file, so this needs
   * `vite` installed there and rejects when the configuration does not load.
   */
  export async function writeModulePage(
    props: AutoMovieHostProductionPage.IWriteProps,
  ): Promise<AutoMovieHostProductionPage.IWrittenPage> {
    return writeProductionModulePage(
      props,
      await findProductionViteConfig(
        loadProductionDependency<IViteConfigLoader>(props.root, "vite"),
        props.root,
      ),
    );
  }

  /**
   * Plan the Vite config that serves or bundles a written module page.
   *
   * Vite merges the page's Three deduplication with the production's resolver
   * options when the page root can resolve Three.
   */
  export function planViteConfig(
    page: AutoMovieHostProductionPage.IPageConfig,
  ): AutoMovieHostProductionPage.IViteConfig {
    return planProductionPageViteConfig(page);
  }
}
