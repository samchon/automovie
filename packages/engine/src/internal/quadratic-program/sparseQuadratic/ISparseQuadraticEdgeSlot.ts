/** An off-diagonal Hessian entry and its CSC slot. */
export interface ISparseQuadraticEdgeSlot {
  column: number;
  row: number;
  at: number;
}
