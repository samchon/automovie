/**
 * Deterministic content-addressed summary of every declaration read and
 * compiled query dependency observed during a synchronous `request.trace`
 * scope.
 */
export interface IAutoMovieCompilerDependency {
  /**
   * True only when every observed read and nested query depended strictly on
   * tracked declarations and deterministic built-in or versioned providers.
   * False when any untracked or unversioned custom provider or stale view was
   * observed; callers must fall back to broad invalidation when `complete` is
   * false.
   */
  readonly complete: boolean;

  /**
   * Deterministic SHA-256 (`sha256:` followed by 64 lowercase hexadecimal
   * digits) across fresh processes over all observed declaration reads
   * (collection, id, path, mode, content digest, inline overlays) and
   * transitive compiled-query dependencies, or `null` when `complete` is false.
   */
  readonly digest: string | null;
}
