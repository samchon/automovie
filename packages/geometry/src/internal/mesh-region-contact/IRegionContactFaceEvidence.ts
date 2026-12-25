/** Local incidence and geometry at one posed triangle. Counts can coexist. */
export interface IRegionContactFaceEvidence {
  /** Edges with no adjacent physical triangle. */
  readonly openEdges: number;
  /** Edges with conflicting winding, collapsed endpoints or extra neighbours. */
  readonly invalidEdges: number;
  /** Pairs of opposed edges folded into the same half-plane. */
  readonly folds: number;
  /** A triangle with zero area or repeated physical vertices. */
  readonly collapsed: boolean;
}
