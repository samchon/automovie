/** One name under which a workspace package publishes a source. */
export interface IWorkspaceModule {
  /** The name an import states, such as `@automovie/host/executable`. */
  specifier: string;

  /** The package that publishes it. */
  name: string;

  /** The package's folder, absolute. */
  folder: string;

  /** The source the name loads, absolute. */
  source: string;
}
