/** The manifest fields that name a workspace package's sources and links. */
export interface IWorkspaceManifest {
  /** The source that the package's name loads, when it has no `exports`. */
  main?: string;

  /** The source behind each public path. */
  exports?: Record<string, string>;

  /** The packages its sources need when they run. */
  dependencies?: Record<string, string>;

  /** The packages its tests and tools need. */
  devDependencies?: Record<string, string>;
}
