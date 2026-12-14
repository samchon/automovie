/*
 * A triangle across a two-triangle edge, and whether both traverse that edge
 * the same way.
 */
export interface INeighbour {
  /*
   * The neighbouring triangle's ordinal.
   */
  other: number;

  /*
   * Whether both triangles traverse the shared edge the same way.
   */
  alike: boolean;
}
