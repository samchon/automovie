/** The files of one package that no root reaches, by why they leave. */
export interface IUnusedFiles {
  /** Unreached non-test files outside `src/internal/test/`. */
  deleted: string[];

  /** Tests and fixtures that import a file that leaves. */
  leaving: string[];
}
