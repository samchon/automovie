/**
 * A reusable partition's two operations.
 */
export interface IDormandPrinceMesh {
  /**
   * An existing interval's exact end, or the proposal, which becomes its end.
   */
  end: (start: number, proposed: number) => number;

  /**
   * Bisect a rejected interval.
   */
  split: (start: number, maximumStep?: number) => boolean;
}
