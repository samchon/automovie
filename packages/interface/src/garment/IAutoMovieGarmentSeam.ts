import type { IAutoMovieGarmentSpan } from "./IAutoMovieGarmentSpan";

/**
 * Oppositely directed runs paired in sewing order.
 *
 * Each run follows contiguous edges. It passes to another panel where a second
 * seam joins the two corners. Equally named notches partition the runs into
 * corresponding intervals.
 */
export interface IAutoMovieGarmentSeam {
  /** @minLength 1 */
  readonly id: string;
  /** @minItems 1 */
  readonly a: readonly IAutoMovieGarmentSpan[];
  /** @minItems 1 */
  readonly b: readonly IAutoMovieGarmentSpan[];
  /**
   * Signed excess of a over b in metres. Defaults to zero. `spread` takes
   * whatever excess either side has. Distribute the excess uniformly by length
   * within each notch interval.
   */
  readonly ease?: number | "spread";
  /**
   * In a garment's declaration, mark `b` with each notch of `a` at the same
   * distance from the seam's start. A cut already holds these notches.
   */
  readonly mark?: true;
}
