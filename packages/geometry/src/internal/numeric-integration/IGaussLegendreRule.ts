/** One Gauss-Legendre rule on [-1, 1]: nodes and their weights. */
export interface IGaussLegendreRule {
  /** Nodes in increasing order. */
  readonly nodes: readonly number[];
  /** Weight of each node; together they are 2. */
  readonly weights: readonly number[];
}
