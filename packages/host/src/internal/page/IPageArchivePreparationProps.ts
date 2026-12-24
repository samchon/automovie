import type * as Esbuild from "esbuild";
/** What the runner needs beyond the request itself. */
export interface IPageArchivePreparationProps {
  /** The production root, resolving the entry's dependencies. */
  root: string;

  /** The preparation entry module's absolute path. */
  entry: string;

  /** Name of the function the entry exports. */
  prepares: string;

  /** The preparation input. */
  spec: unknown;

  /** Host shutdown cancels preparation for every coalesced client. */
  signal?: AbortSignal;

  /** The staging file the archive is written to. */
  output: string;

  /** The folder that keeps results of the entry's stages. Without it none is kept. */
  stages?: string;

  /** The production's esbuild, bundling the entry for the child. */
  esbuild: typeof Esbuild;

  /** The most wall-clock time the child may take. */
  timeoutMs: number;

  /**
   * Optional host-owned compiled bundle cache keyed by resolved root, exported
   * function and entry path, reusing one esbuild bundle across multiple cold preparations within
   * a single CLI server lifetime.
   */
  bundleCache?: Map<string, string>;

  /**
   * Each stderr chunk of the child, forwarded live. Defaults to the CLI
   * host's own stderr, where capture callers already watch.
   */
  stderr?: (chunk: string) => void;
}
