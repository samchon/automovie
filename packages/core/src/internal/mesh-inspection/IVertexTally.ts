/*
 * One vertex of a piece: its piece-local number and the fan of its first slot.
 */
export interface IVertexTally {
  /*
   * The vertex's number within its piece, in first-use order.
   */
  local: number;

  /*
   * The fan root of the corner slot that first used the vertex.
   */
  fan: number;
}
