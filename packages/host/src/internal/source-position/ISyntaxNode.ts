/** A node of an ESTree program. Its `start` is an offset of UTF-16 units. */
export interface ISyntaxNode {
  readonly type: string;
  readonly [field: string]: unknown;
}
