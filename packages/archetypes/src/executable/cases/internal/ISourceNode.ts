/** One node of a parsed TypeScript source, read by field name. */
export interface ISourceNode {
  /** ESTree or TS-ESTree node type. */
  readonly type: string;

  /** Offset of the node's first character. */
  readonly start: number;

  /** Every other field of the node. */
  readonly [field: string]: unknown;
}
