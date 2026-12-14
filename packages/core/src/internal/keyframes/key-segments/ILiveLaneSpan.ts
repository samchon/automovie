export interface ILiveLaneSpan {
  readonly at: (u: number) => number;
  readonly speed: (u: number) => number;
}
