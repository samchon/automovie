/** A failed premise with its named quantities. */
export interface ISolidRailExplainReport {
  reason: string;
  numbers: Record<string, number>;
}
