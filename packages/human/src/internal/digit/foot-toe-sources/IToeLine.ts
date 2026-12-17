/** Toe axis in the foot's longitudinal and transverse chart, mm. */
export interface IToeLine {
  start: number;
  end: number;
  breadth: number;
  at(s: number): number;
}
