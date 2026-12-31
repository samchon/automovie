import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";

import type { IPageArchiveMemory } from "./IPageArchiveMemory";
import type { IPageArchiveRequest } from "./IPageArchiveRequest";
import type { IPageArchiveRunner } from "./IPageArchiveRunner";

/** How an archive plugin deviates from its production defaults. */
export interface IPageArchivePluginOptions {
  /** Start optional accounting for one resolved HTTP request, including its delivery. */
  beginTrial?: () => IAutoMovieCompilerJobRequest.ITrial;

  /** Read the resolved SDK fingerprint for this capture. */
  sdkIdentity?: () => Promise<string>;

  /**
   * The capture host's in-memory archives, retained for the server's
   * lifetime. With none, every GET streams from disk.
   */
  archives?: IPageArchiveMemory;

  /**
   * The Node-side preparation seam, replaced by tests. The default bundles
   * the entry with the production's esbuild and executes it in a plain
   * `node` child.
   */
  prepare?: IPageArchiveRunner;

  /**
   * Optional observer called once each time a preparation run actually begins
   * (after disk short-circuit checks), before the child runs or the failure of
   * its bundle is answered.
   */
  onPrepare?: (request: IPageArchiveRequest) => void;

  /**
   * Absolute path of the served subject module inside `root`, allowing
   * preparation entries declared relative to the module's package root (or
   * sibling `./` paths) to resolve when invoked from a monorepo root.
   */
  modulePath?: string;

  /**
   * Optional callback receiving live stderr chunks from the default
   * preparation child process.
   */
  stderr?: (chunk: string) => void;

  /**
   * The most wall-clock time one preparation child may take.
   *
   * Thirty minutes by default: a cold spike replaces a browser-tab
   * preparation that a minute-scale page timeout would kill, and capture
   * callers accept a long first frame.
   */
  prepareTimeoutMs?: number;
}
