/** Stable production finding with a machine identity and an owned correction. */
export interface IAutoMovieDiagnostic {
  /**
   * Non-blank code of the check that found it, stable across runs, such as
   * `stage-invalid`. Each check names its own, so a new check edits no list.
   */
  code: string;

  /** Whether the diagnostic blocks the current operation. */
  category: "error" | "warning";

  /** Pipeline phase that owns the correction. */
  phase: "project" | "design" | "source" | "compile" | "review" | "render";

  /** Stable target identity. */
  target: string;

  /** Project-relative file or null when no one file owns it. */
  path: string | null;

  /**
   * Human-readable cause followed by the concrete correction owned by this
   * phase. Do not discard it and retry unchanged.
   */
  message: string;
}
