/** Selects the declaration kinds and source extensions in a package. */
export interface ICreateEvidenceConfigProps {
  /** Check documented declarations and types, plus functions by default. */
  scope?: "functions" | "types";

  /** Extensions without a leading dot. Defaults to `["ts"]`. */
  extensions?: readonly ("ts" | "tsx" | "mts" | "cts")[];
}
