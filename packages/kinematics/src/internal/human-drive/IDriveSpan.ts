export interface IDriveSpan {
  readonly start: number;
  readonly end: number;
  readonly exit: number;
  readonly speed: number;
  at(second: number): number;
  rate(second: number): number;
}
