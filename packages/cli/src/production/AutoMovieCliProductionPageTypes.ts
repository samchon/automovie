/** Named contracts for writing a production module page and its Vite config. */
export namespace AutoMovieCliProductionPageTypes {
  /** Inputs for writing the generated page files. */
  export interface WriteProps {
    /** Production directory used to resolve the page's files. */
    root: string;

    /** Path of the subject module, relative to `root` or absolute. */
    module: string;

    /** Short page name used at the start of the scratch folder name. */
    kind: string;

    /** The page's `<title>` text. */
    title: string;

    /** The body's markup before the script. */
    body: string;

    /** Write `main.js` from the module's import specifier. */
    script: (specifier: string) => string;
  }

  /** Production paths shared by page writing and Vite configuration. */
  export interface PageConfig {
    /** The page's folder, the root it is served from. */
    folder: string;

    /**
     * The production's Vite config file, under any name Vite searches, or
     * `false` when it has none.
     */
    configFile: string | false;

    /** The production's `public` folder, or `false` when it has none. */
    publicDir: string | false;
  }

  /** A written production page and its cleanup operation. */
  export interface WrittenPage extends PageConfig {
    /** Delete the scratch folder. */
    remove: () => void;
  }

  /** The page's dependency-scanner options. */
  export interface DependencyScan {
    /** The page's own `index.html`, relative to its root. */
    entries: string[];
  }

  /** The packages Vite resolves from the page root for every importer. */
  export interface ResolveOptions {
    /** Three when it is available from the page root. */
    dedupe: string[];
  }

  /** Vite configuration shared by the page's development and build hosts. */
  export interface ViteConfig {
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

    /** Package resolution shared by the SDK and the production. */
    resolve: ResolveOptions;

    /** The dependency scanner's entry. */
    optimizeDeps: DependencyScan;
  }

  /** How Vite bundles the CommonJS modules a page imports. */
  export interface CommonjsOptions {
    /** Wrap every CommonJS module, so a require cycle initializes lazily. */
    strictRequires: true;
  }

  /** Bundling options every AutoMovie page build takes. */
  export interface BuildOptions {
    /** The JavaScript the bundle is written for. */
    target: "es2022";

    /** The CommonJS handling the published SDK needs. */
    commonjsOptions: CommonjsOptions;
  }
}
