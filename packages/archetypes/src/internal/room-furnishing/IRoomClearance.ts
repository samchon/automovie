/**
 * One published clear floor figure in metres, with the clause that sets it.
 */
export interface IRoomClearance {
  /**
   * Reach out from the piece's face.
   */
  depth: number;

  /**
   * Length along the face, or null where the kit spans the face it serves.
   */
  width: number | null;

  /**
   * The clause, quoted with its address.
   */
  source: string;
}
