import type { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

/** Rows of a body solve over the keys that they join. */
export interface IBodyGroup {
  readonly blocks: readonly number[];
  readonly group: Omit<Solve.IConstrainedGroup, "blocks">;
  /** The film second that the rows judge. */
  readonly time: number;
  /** The limit that a row belongs to. */
  name(row: number): string;
  /** Fill the values at the changes of all keys. */
  read(point: Float64Array): void;
  /** Fill the slopes at the changes read last. */
  slope(): void;
}
