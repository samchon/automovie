/** The argument of `prepareSweep`. */
export interface IHingedSwivelSweepFixed<T> {
  better: (a: T, b: T) => boolean;
  refine: (probe: (angle: number) => T, angle: number) => T;
  certified?: (candidate: T) => boolean;
}
