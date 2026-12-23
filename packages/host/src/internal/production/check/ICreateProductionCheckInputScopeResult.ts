export interface ICreateProductionCheckInputScopeResult {
  /**
   * Canonical production directory.
   */
  readonly project: () => Promise<string>;
  /**
   * Canonical Git worktree containing the project, when there is one.
   */
  readonly checkout: () => Promise<string | null>;
  /**
   * Refuse a source whose bytes changed after it loaded.
   */
  readonly verifySources: (
    sources: ReadonlyMap<string, string>,
  ) => Promise<void>;
  /**
   * The project-relative name and SHA-256 of each named file, without walking
   * the project. A module adds the files that `sources` lists for it, or only
   * its own file when nothing recorded what it loaded.
   */
  readonly hashInputs: (
    names: readonly string[],
    module?: {
      readonly source: string | undefined;
      readonly sources?: (
        file: string | undefined,
      ) => ReadonlyMap<string, string>;
    },
  ) => Promise<readonly (readonly [name: string, sha256: string])[]>;
}
