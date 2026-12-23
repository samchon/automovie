/** One node of a parsed module, in the ESTree form. */
export interface ISyntaxNode {
  type: string;
  [field: string]: unknown;
}
