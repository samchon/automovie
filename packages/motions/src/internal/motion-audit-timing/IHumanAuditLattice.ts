/** Read grid samples without materializing their seconds. */
export interface IHumanAuditLattice {
  /**
   * Number of sampled instants.
   */
  length: number;
  /**
   * Film second at a zero-based index in this grid.
   */
  at(index: number): number;
}
