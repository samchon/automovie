import type { AutoMovieCliInspectTypes } from "./AutoMovieCliInspectTypes";
import { INSPECT_HOST_OPTIONS } from "../internal/inspect/INSPECT_HOST_OPTIONS";
import { readInspectHostOptions } from "../internal/inspect/readInspectHostOptions";
import { formatInspectorUrl } from "../internal/inspect/formatInspectorUrl";
import { runInspectCommand } from "../internal/inspect/runInspectCommand";
import { serveInspectorPage } from "../internal/inspect/serveInspectorPage";

/** Public operations for the `automovie inspect` command and Inspector page. */
export namespace AutoMovieCliInspect {
  /**
   * Command options admitted by `readHostOptions`, written `--<name>`; every
   * other option is a key of the capture request grammar and becomes the
   * page's address.
   */
  export const OPTIONS: readonly string[] = INSPECT_HOST_OPTIONS;

  /** Separate Inspector host options from the page's request options. */
  export function readHostOptions(
    values: ReadonlyMap<string, string>,
  ): AutoMovieCliInspectTypes.HostOptions {
    return readInspectHostOptions(values);
  }

  /** Format request values as the Inspector URL's query in their given order. */
  export function formatUrl(
    base: string,
    values: readonly AutoMovieCliInspectTypes.QueryPair[],
  ): string {
    return formatInspectorUrl(base, values);
  }

  /** Run `automovie inspect`, printing its URL and serving until interrupted. */
  export async function inspect(
    props: AutoMovieCliInspectTypes.InspectProps,
  ): Promise<number> {
    return runInspectCommand(props, __dirname);
  }

  /** Start the Inspector page and return its address and cleanup operation. */
  export async function servePage(
    props: AutoMovieCliInspectTypes.ServePageProps,
  ): Promise<AutoMovieCliInspectTypes.ServedPage> {
    return serveInspectorPage(props);
  }
}
