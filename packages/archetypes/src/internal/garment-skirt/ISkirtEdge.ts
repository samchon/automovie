/** An XPBD stretch constraint with its flat rest length. */
export interface ISkirtEdge {
  readonly a: number;
  readonly b: number;
  readonly rest: number;
  readonly bend: boolean;
}
