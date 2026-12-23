/** Edges of a skin that ask for a change (`relaxHumanSkinShift`). */
export interface IHumanSkinSprings {
  /** The two vertices of each edge among those that may move, or -1 for one that holds still. */
  from: Int32Array;
  to: Int32Array;
  weight: Float64Array;

  /** The wanted difference of the two shifts, three components an edge, metres. */
  want: Float64Array;
}
