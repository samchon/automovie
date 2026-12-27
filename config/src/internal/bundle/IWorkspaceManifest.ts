import type { ISdkManifest } from "../surface/ISdkManifest";

/** The manifest fields that name a workspace package's sources and links. */
export interface IWorkspaceManifest {
  /** The name other packages import. */
  name: string;

  /** The source that the package's name loads, when it has no `exports`. */
  main?: string;

  /** The source behind each public path, alone or by the condition that asks for it. */
  exports?: Record<string, string | Record<string, string>>;

  /** The public paths that replace the source entries at pack time. */
  publishConfig?: Pick<ISdkManifest["publishConfig"], "exports">;

  /** The packages its sources need when they run. */
  dependencies?: Record<string, string>;

  /** The packages its tests and tools need. */
  devDependencies?: Record<string, string>;
}
