/** A stored integral and its local cubic reader. */
export interface IRotorcraftArcPhaseSpan {
  end: number;
  at: (t: number) => number[];
}
