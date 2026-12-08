/** One interval of the prepared vertical displacement, relative to the bed. */
export interface IHumanFlightBounceSpan {
  start: number;
  end: number;
  contact: boolean;
  divisions: number;
  at: (seconds: number) => number;
  rate: (seconds: number) => number;
}
