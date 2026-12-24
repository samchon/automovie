import type { IReadingFinding } from "./IReadingFinding";
import type { IReadingRemedy } from "./IReadingRemedy";
import type { ReadingPath } from "./ReadingPath";

/** What one check has to say about one place. */
export interface IReadingFault
  extends
    Pick<IReadingFinding, "kind" | "expected" | "reason" | "fix">,
    Partial<Pick<IReadingFinding, "value" | "feasible" | "causes">> {
  /** The place in the declaration. */
  readonly segments: ReadingPath;

  /** Whether the result is what was declared. Absent, it is not. */
  readonly warning?: boolean;

  /** Whether the reading goes on with what it has. Absent, it needs another text. */
  readonly told?: boolean;

  /** What to read instead. Absent, it follows from the place. */
  readonly remedy?: IReadingRemedy;
}
