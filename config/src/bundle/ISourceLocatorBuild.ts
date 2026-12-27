import type { ISourceTransformer } from "../internal/bundle/ISourceTransformer";
import type { ISourceLocatorLoaded } from "./ISourceLocatorLoaded";

/** What the source-locator plugin uses of an esbuild build. */
export interface ISourceLocatorBuild {
  /** The release that bundles. */
  esbuild: ISourceTransformer;

  /** Answer for the sources whose absolute path matches. */
  onLoad(
    options: { filter: RegExp },
    load: (args: { path: string }) => Promise<ISourceLocatorLoaded | undefined>,
  ): void;
}
