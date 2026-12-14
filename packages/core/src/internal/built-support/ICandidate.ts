/*
 * One candidate support: its id, its kind and its gap under a piece.
 */
export interface ICandidate {
  /*
   * Surface id or staged node.
   */
  id: string;

  /*
   * Whether it is a walkable surface of the stage space.
   */
  surface: boolean;

  /*
   * Signed gap of the piece's underside above the candidate's face, or of the
   * candidate's underside above the piece's top, metres.
   */
  gap: number;
}
