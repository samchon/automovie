import type { IWorkspaceManifest } from "./IWorkspaceManifest";

/** One package of the workspace, as another package reaches it. */
export interface IWorkspacePackage {
  /** The package's real folder. */
  folder: string;

  /** The package's own manifest. */
  manifest: IWorkspaceManifest;

  /** The names of the installed packages it declares. */
  installed: string[];
}
