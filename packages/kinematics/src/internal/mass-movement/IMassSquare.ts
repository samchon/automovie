/** One squared difference of the goal: `weight * (sum(factor * unknown) - value)^2`. */
export interface IMassSquare {
  readonly on: readonly (readonly [unknown: number, factor: number])[];
  readonly value: number;
  readonly weight: number;
}
