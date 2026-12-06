/** A ramp down, held travel and ramp up, in action seconds. */
export interface IHumanFootPedalStroke {
  start: number;
  peak: number;
  release: number;
  end: number;
  share: number;
}
