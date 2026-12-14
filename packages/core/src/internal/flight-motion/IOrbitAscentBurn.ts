/** A fixed-thrust burn and its remaining mass before separation. */
export interface IOrbitAscentBurn {
  start: number;
  end: number;
  separation: number;
  propellant: number;
  spent: number;
  exhaust: number;
  thrust: number;
}
