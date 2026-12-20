// Degrees from local +X toward +Z. A full turn wraps without a duplicate.
export interface IFormArc {
  readonly from: number;
  readonly to: number;
  readonly segments: number;
}
