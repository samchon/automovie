export interface ITrafficChange {
  readonly lane: number;
  readonly shift: number;
  readonly start: number;
  readonly end: number;
  readonly duration: number;
}
