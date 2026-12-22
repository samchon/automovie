import type { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

import type { IBodySource } from "./IBodySource";

/** Rows of a body solve over the controls that they read. */
export interface IBodyGroup extends Pick<IBodySource, "name" | "unit"> {
  readonly group: Solve.IConstrainedGroup;
  /** The film second that the rows judge. */
  readonly time: number;
  /** What the rows came from, null for those that only join controls. */
  readonly source: IBodySource | null;
}
