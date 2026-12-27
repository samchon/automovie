import type * as Esbuild from "esbuild";

/** The bundled script of a preparation entry, ready for a child process. */
export interface IPageArchiveBundle {
  /** Distinguishes the script from the failure of its build. */
  readonly success: true;

  /** The whole program that the child runs. */
  readonly script: string;

  /** The esbuild that made it. */
  readonly esbuild: typeof Esbuild;

  /** The package folder that the entry was bundled in. */
  readonly root: string;
}
