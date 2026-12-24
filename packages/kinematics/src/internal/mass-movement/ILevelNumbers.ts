/**
 * Numbers of a vector in level axes: four powers of the seconds, and the factors of
 * `exp(w u)` and `exp(-w u)`.
 */
export interface ILevelNumbers {
  readonly x: readonly number[];
  readonly y: readonly number[];
  readonly z: readonly number[];
}
