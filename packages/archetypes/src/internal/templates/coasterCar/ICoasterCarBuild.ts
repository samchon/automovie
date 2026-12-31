export interface ICoasterCarBuild {
  readonly floor: number;
  readonly panel: number;
  readonly back: number;
  readonly front: number;
  readonly seatBehind: number;
  readonly boardingAhead: number;
  readonly threshold: number;
  readonly ground: number;
  readonly wheelRoom: Readonly<{ readonly beside: number; readonly above: number }>;
  readonly wheelbase: number;
  readonly bar: number;
  readonly lap: Readonly<{ readonly beside: number; readonly ahead: number; readonly over: number; readonly turn: number }>;
}
