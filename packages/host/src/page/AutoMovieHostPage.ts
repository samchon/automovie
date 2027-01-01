import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import type { IAutoMovieRenderDrawFrameTransport } from "@automovie/render";

import { findAvailableLoopbackPort } from "../internal/page/findAvailableLoopbackPort";

/** Public page-serving operations for the CLI. */
export namespace AutoMovieHostPage {
  /**
   * Ask the OS for a free port on `127.0.0.1`. The later bind can fail if the
   * port is taken.
   */
  export function findFreePort(): Promise<number> {
    return findAvailableLoopbackPort();
  }

  /** Input for serving a subject draw page. */
  export interface IServeDrawPageInput {
    /** Supply a separate trial for each resolved archive request through final delivery. */
    beginArchiveTrial?: () => IAutoMovieCompilerJobRequest.ITrial;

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
     * Pages sharing this server reuse one another's archives without a disk
     * read, except those that exceed what the kept ones leave of the byte
     * budget. The bytes are released by `close` and never survive the server.
     */
    reuseArchives?: boolean;
    /** Read the resolved SDK fingerprint for this capture. */
    sdkIdentity?: () => Promise<string>;

    /**
     * Stops the start of the page. It also says that the caller closes the
     * served page when this aborts, so Vite leaves SIGTERM to the caller.
     */
    signal?: AbortSignal;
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
    const { serveProductionDrawPage } = await import(
      "../internal/page/serveProductionDrawPage"
    );
    return serveProductionDrawPage(props);
  }
}
