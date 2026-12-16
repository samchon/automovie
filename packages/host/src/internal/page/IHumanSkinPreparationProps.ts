import type * as Esbuild from "esbuild";
/** What the runner needs beyond the request itself. */
export interface IHumanSkinPreparationProps {
  /** The production root, resolving the entry's dependencies. */
  root: string;

  /** The preparation entry module's absolute path. */
  entry: string;

  /** The preparation input. */
  spec: unknown;

  /** Host shutdown cancels preparation for every coalesced client. */
  signal?: AbortSignal;

  /** The staging file the archive is written to. */
  output: string;

  /** The production's esbuild, bundling the entry for the child. */
  esbuild: typeof Esbuild;

  /** The most wall-clock time the child may take. */
  timeoutMs: number;

  /**
   * Optional explicit count of `worker_threads` workers for self-contact
   * preparation (`0` forces synchronous fallback, `1` runs a single worker for
   * 1/N parity checks, omitted uses `resolveContactWorkerCount`).
   */
  workers?: number;

  /**
   * Optional host-owned compiled bundle cache keyed by resolved root and entry
   * path, reusing one esbuild bundle across multiple cold preparations within
   * a single CLI server lifetime.
   */
  bundleCache?: Map<string, string>;

  /**
   * Each stderr chunk of the child, forwarded live. Defaults to the CLI
   * host's own stderr, where capture callers already watch.
   */
  stderr?: (chunk: string) => void;
}
