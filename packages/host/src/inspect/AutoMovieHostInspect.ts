import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";

import { formatInspectorUrl } from "../internal/inspect/formatInspectorUrl";

/** Public operations for the `automovie inspect` command and inspector page. */
export namespace AutoMovieHostInspect {
  /** Inputs to start a Vite inspector page. */
  export interface IServePageProps {
    /** Supply a separate trial for each resolved archive request through final delivery. */
    beginArchiveTrial?: () => IAutoMovieCompilerJobRequest.ITrial;

    /** Production directory used to resolve the subject module. */
    root: string;

    /** Path of the subject module, relative to `root` or absolute. */
    module: string;

    /** The production's Vite instance. */
    vite: unknown;

    /** The port to listen on, or null for a free one. */
    port: number | null;

    /** The JSON value passed to the module's `subjects`, or null. */
    props: unknown;

    /** Optional executable and fixed arguments for capture from `root`. */
    captureCommand?: readonly [string, ...string[]];

    /**
     * The shell whose syntax the page offers the command in first, by the
     * inspector's name for it; POSIX by default.
     */
    captureShell?: "posix" | "fish" | "powershell" | "cmd";

    /**
     * Says that the caller closes the page when this aborts, so Vite leaves
     * SIGTERM to the caller.
     */
    signal?: AbortSignal;
  }

  /** A running inspector page and its cleanup operation. */
  export interface IServedPage {
    /** Address of the inspector page, without a query. */
    url: string;

    /** Stop the server and delete the page. */
    close: () => Promise<void>;
  }

  /** Format request values as the inspector URL's query in their given order. */
  export function formatUrl(
    base: string,
    values: readonly (readonly [key: string, value: string])[],
  ): string {
    return formatInspectorUrl(base, values);
  }

  /** Start the inspector page and return its address and cleanup operation. */
  export async function servePage(
    props: AutoMovieHostInspect.IServePageProps,
  ): Promise<AutoMovieHostInspect.IServedPage> {
    const { serveInspectorPage } = await import(
      "../internal/inspect/serveInspectorPage"
    );
    return serveInspectorPage(props);
  }
}
