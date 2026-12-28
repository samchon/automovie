import type { ISourceLocatorBuild } from "./ISourceLocatorBuild";

/** An esbuild plugin of any release that gives sources their own location. */
export interface ISourceLocator {
  /** The name esbuild reports. */
  name: string;

  /** Take the matching sources of a build. */
  setup(build: ISourceLocatorBuild): void;
}
