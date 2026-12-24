import type { ISourceTransformer } from "../internal/bundle/ISourceTransformer";

/** An esbuild plugin of any release that gives sources their own location. */
export interface ISourceLocator {
  /** The name esbuild reports. */
  name: string;

  /** Take the matching sources of a build. */
  setup(build: ISourceLocator.IBuild): void;
}
export declare namespace ISourceLocator {
  /** What the plugin uses of a build. */
  export interface IBuild {
    /** The release that bundles. */
    esbuild: ISourceTransformer;

    /** Answer for the sources whose absolute path matches. */
    onLoad(
      options: { filter: RegExp },
      load: (args: { path: string }) => Promise<ILoaded | undefined>,
    ): void;
  }

  /** A source that reads its own location. */
  export interface ILoaded {
    contents: string;
    loader: "js";
    resolveDir: string;
  }
}
