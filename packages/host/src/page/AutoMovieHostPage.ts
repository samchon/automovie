import type { IAutoMovieRenderDrawFrameTransport } from "@automovie/render";

import { HUMAN_SKIN_PRODUCER } from "../internal/page/HUMAN_SKIN_PRODUCER";
import type { IPageArchiveProducer } from "../internal/page/IPageArchiveProducer";
import { findAvailableLoopbackPort } from "../internal/page/findAvailableLoopbackPort";
import { resolvePageArchive } from "../internal/page/resolvePageArchive";
import { resolvePageArchiveProducer } from "../internal/page/resolvePageArchiveProducer";
import { serveProductionDrawPage } from "../internal/page/serveProductionDrawPage";
import { readProductionSdkIdentity } from "../internal/production/imports/readProductionSdkIdentity";

/** Public page-serving operations for the CLI. */
export namespace AutoMovieHostPage {
  /** Locate the prepared skins of `human`, as `archiveLocator` does. */
  export async function skinArchiveLocator(
    root: string,
  ): Promise<(version: string, hash: string) => string> {
    return archiveLocator(root, HUMAN_SKIN_PRODUCER.name);
  }

  /**
   * Locate a producer's archives for the current SDK snapshot without
   * preparing one.
   *
   * @param name The producer: lower-case words and digits joined by hyphens.
   * @throws When the name, a version or a hash is malformed.
   */
  export async function archiveLocator(
    root: string,
    name: string,
  ): Promise<(version: string, hash: string) => string> {
    const producer: IPageArchiveProducer | null =
      resolvePageArchiveProducer(name);
    if (producer === null)
      throw new Error(
        `An archive producer is named by lower-case words and hyphens: ${name}`,
      );
    const sdk = await readProductionSdkIdentity(root, "process");
    return (version: string, hash: string): string => {
      if (!/^v[1-9]\d{0,8}$/u.test(version) || !/^[0-9a-f]{64}$/u.test(hash))
        throw new Error("Expected an archive version and SHA-256 input hash.");
      return resolvePageArchive(root, producer, version, hash, sdk).file;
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
     * Retain the served archives of every producer in memory until close.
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
