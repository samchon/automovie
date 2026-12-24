import type { IReadingFinding } from "./IReadingFinding";
import type { ReadingPath } from "./ReadingPath";

/** What one check has to say about one place. */
export interface IReadingFault
  extends Pick<IReadingFinding, "kind" | "expected" | "reason" | "fix">,
    Partial<Pick<IReadingFinding, "value" | "feasible" | "causes">> {
  /** The place in the declaration. */
  readonly segments: ReadingPath;

  /** Whether the declaration is read all the same. Absent, it is refused. */
  readonly warning?: boolean;
}
