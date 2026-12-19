/** The files of one package that no root reaches, by what happens to them. */
export interface IUnusedFiles {
  /** Unreached non-test files that no kept fixture imports. */
  deleted: string[];

  /** Tests that import a deleted file or a leaving test. */
  leaving: string[];

  /** Unreached files outside `src/internal/test/` that stay only because a kept fixture imports them. */
  held: string[];
}
