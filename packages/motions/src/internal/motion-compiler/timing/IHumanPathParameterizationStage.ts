/**
 * One TOPP-RA stage's prepared program (`Seidel::initialize`).
 */
export interface IHumanPathParameterizationStage {
  /**
   * The length of its outgoing interval (`m_deltas`), absent at the last knot.
   */
  delta: number | undefined;

  /**
   * Its rows, the first two reserved for the next stage's bounds.
   */
  rows: readonly [number, number, number][];

  /**
   * Its lower bounds on (u, x).
   */
  low: [number, number];

  /**
   * Its upper bounds on (u, x).
   */
  high: [number, number];
}
