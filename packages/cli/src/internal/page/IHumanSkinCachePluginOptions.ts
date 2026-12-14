import type { IHumanSkinMemoryStore } from "./IHumanSkinMemoryStore";
import type { IHumanSkinPrepareRunner } from "./IHumanSkinPrepareRunner";

/** How a human skin cache plugin deviates from its production defaults. */
export interface IHumanSkinCachePluginOptions {
  /**
   * The capture host's in-memory archives, retained for the server's
   * lifetime. With none, every GET streams from disk.
   */
  skinArchives?: IHumanSkinMemoryStore;

  /**
   * The Node-side preparation seam, replaced by tests. The default bundles
   * the entry with the production's esbuild and executes it in a plain
   * `node` child.
   */
  prepare?: IHumanSkinPrepareRunner;

  /**
   * The most wall-clock time one preparation child may take.
   *
   * Thirty minutes by default: a cold spike replaces a browser-tab
   * preparation that a minute-scale page timeout would kill, and capture
   * callers accept a long first frame.
   */
  prepareTimeoutMs?: number;
}
