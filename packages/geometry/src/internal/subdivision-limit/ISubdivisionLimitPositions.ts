/**
 * Indexed position storage for the subdivision limit solve: the caller's
 * positions, the next iterate and the swap between them.
 */
export interface ISubdivisionLimitPositions {
  [index: number]: number;
  length: number;
}
