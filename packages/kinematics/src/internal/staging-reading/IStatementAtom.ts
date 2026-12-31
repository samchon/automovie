import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { StatementField } from "./StatementField";

/** One field of a statement that the walk over the table has reached. */
export interface IStatementAtom {
  /** What it holds. */
  readonly field: StatementField;

  /** Its declared value. */
  readonly value: unknown;

  /** Its place in the staging. */
  readonly segments: AutoMovieGeometryRigReadingOperations.ReadingPath;

  /** The records around it, the statement first. */
  readonly owners: readonly Readonly<Record<string, unknown>>[];
}
