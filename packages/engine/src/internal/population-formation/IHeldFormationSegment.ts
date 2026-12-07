
export interface IHeldFormationSegment<State> {
  start: number;
  end: number;
  retained: State;
  read: (t: number) => State;
}
