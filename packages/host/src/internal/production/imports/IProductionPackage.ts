/** One package a production reaches through its declared dependencies. */
export interface IProductionPackage {
  /** The package's real folder. */
  readonly folder: string;

  /** The text of its `package.json`. */
  readonly text: string;

  /** The parsed `package.json`. */
  readonly manifest: IProductionPackage.IManifest;
}
export namespace IProductionPackage {
  /** The manifest fields that decide what a package is and where it starts. */
  export interface IManifest {
    name?: string;
    version?: string;
    main?: string;
    module?: string;
    types?: string;
    typings?: string;
    browser?: string | Record<string, string | false>;
    exports?: ExportTarget;
    dependencies?: Record<string, string>;
    optionalDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  }

  /** A manifest's `exports`: a path, conditions or subpaths, fallbacks, or null. */
  export type ExportTarget =
    | string
    | null
    | ExportTarget[]
    | { [key: string]: ExportTarget };
}
