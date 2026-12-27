import type * as Esbuild from "esbuild";

import type { IPageArchiveRequest } from "./IPageArchiveRequest";

/** What the runner needs beyond the request itself. */
export interface IPageArchivePreparationProps extends IPageArchiveRequest {
  /** The production root, resolving the entry's dependencies. */
  root: string;

  /** The folder that keeps results of the entry's stages. Without it none is kept. */
  stages?: string;

  /** The production's esbuild, bundling the entry for the child. */
  esbuild: typeof Esbuild;

  /** The most wall-clock time the child may take. */
  timeoutMs: number;

  /** The entry's bundle, when the host has it already. Without it the entry is bundled now. */
  script?: string;

  /**
   * Each stderr chunk of the child, forwarded live. Defaults to the CLI
   * host's own stderr, where capture callers already watch.
   */
  stderr?: (chunk: string) => void;
}
