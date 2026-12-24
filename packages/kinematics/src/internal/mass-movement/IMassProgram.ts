import type { IMassRow } from "./IMassRow";
import type { IMassSquare } from "./IMassSquare";
import type { IMassWishRow } from "./IMassWishRow";

/** A convex program over the unknown numbers of a movement. */
export interface IMassProgram {
  /** Size of each unknown, so that the solver sees numbers near 1 for every body. */
  readonly units: readonly number[];

  /** Size of the goal's squares, in their unit. */
  readonly size: number;

  readonly rows: readonly IMassRow[];
  readonly squares: readonly IMassSquare[];
  readonly wishes: readonly IMassWishRow[];
}
