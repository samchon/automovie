import type { IAutoMovieRenderDrawFrameTransport } from "@automovie/render";

import { findAvailableLoopbackPort } from "../internal/page/findAvailableLoopbackPort";
import { resolveHumanSkinArchive } from "../internal/page/resolveHumanSkinArchive";
import { readProductionSdkIdentity } from "../internal/production/imports/readProductionSdkIdentity";
import { serveProductionDrawPage } from "../internal/page/serveProductionDrawPage";

/** Public page-serving operations for the CLI. */
export namespace AutoMovieHostPage {
  /** Locate archives for the current SDK snapshot without preparing a skin. */
  export async function skinArchiveLocator(
    root: string,
  ): Promise<(version: string, hash: string) => string> {
    const sdk = await readProductionSdkIdentity(root, "process");
    return (version: string, hash: string): string => {
      if (!/^v[1-9]\d{0,8}$/u.test(version) || !/^[0-9a-f]{64}$/u.test(hash))
        throw new Error("Expected a skin version and SHA-256 input hash.");
      return resolveHumanSkinArchive(root, version, hash, sdk).file;
    };
  }

  /**
   * Ask the OS for a free port on `127.0.0.1`. The later bind can fail if the
   * port is taken.
   */
  export function findFreePort(): Promise<number> {
    return findAvailableLoopbackPort();
  }

  /** Input for serving a subject draw page. */
  export interface IServeDrawPageInput {
    /** Production directory used to resolve the subject module. */
    root: string;

    /** Path of the subject module, relative to `root` or absolute. */
    module: string;

    /** The production's `vite`. */
    vite: unknown;

    /**
     * Observe the Vite server's start. The start and optional completion
     * callbacks must return normally.
     */
    begin?: (stage: "vite-serve") => (() => void) | undefined;

    /**
     * Retain served prepared-skin archives in memory until close.
     *
     * Every GET of one archive after the first reads no disk, so pages sharing
     * this server reuse one another's preparations. The bytes are host-owned,
     * bounded and released by `close`; they never survive the server.
     */
    reuseSkinArchives?: boolean;
    /** Read the resolved SDK fingerprint for this capture. */
    sdkIdentity?: () => Promise<string>;
  }

  /** Handle returned by the served subject draw page. */
  export interface IServeDrawPageHandle {
    /** Address of the draw page. */
    url: string;

    /** Stop the server and delete this run's page files. */
    close: () => Promise<void>;

    /** Optional same-origin binary frame transport hosted on the page's server. */
    frameTransport?: IAutoMovieRenderDrawFrameTransport;
  }

  /**
   * Serve a subject-only draw page from the production's Vite dev server.
   *
   * Load the module's `subjects` export with the production's configuration,
   * assets and plugins. Vite pre-bundles the dependencies once and keeps them
   * in `node_modules/.cache/automovie/draw/.vite` until the lockfile or
   * configuration changes. Serve on `127.0.0.1` with `strictPort`, without hot
   * reloading.
   *
   * Remove this run's page files if startup fails or when the caller closes it.
   */
  export async function serveDrawPage(
    props: AutoMovieHostPage.IServeDrawPageInput,
  ): Promise<AutoMovieHostPage.IServeDrawPageHandle> {
    return serveProductionDrawPage(props);
  }
}
