import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import type * as Esbuild from "esbuild";

import type { IPageArchiveRequest } from "./IPageArchiveRequest";

/** What the runner needs beyond the request itself. */
export interface IPageArchivePreparationProps extends IPageArchiveRequest {
  /** Optional caller-owned measurement of a resolved preparation. */
  readonly trial?: IAutoMovieCompilerJobRequest.ITrial;
  /** The production root, resolving the entry's dependencies. */
  root: string;

  /** Where results of the entry's stages are kept. Without it none is kept. */
  stages?: {
    readonly folder: string;

    /** Hears the bytes that a child kept, or infinity when it ended without saying. */
    readonly wrote: (bytes: number) => void;

    /**
     * The digest of the whole script of an entry that lists no stage of its own,
     * so that its stages are kept while the script stays the same.
     */
    readonly whole?: string;
  };

  /** The production's esbuild, bundling the entry for the child. */
  esbuild: typeof Esbuild;

  /** The most wall-clock time the child may take. */
  timeoutMs: number;

  /** The entry's bundle, when the host has it already. Without it the entry is bundled now. */
  script?: string;

  /**
   * A pre-written bundle file kept by the caller across runs, bypassing
   * per-run temp writes and removals.
   */
  scriptFile?: string;

  /**
   * Each stderr chunk of the child, forwarded live. Defaults to the CLI
   * host's own stderr, where capture callers already watch.
   */
  stderr?: (chunk: string) => void;
}
