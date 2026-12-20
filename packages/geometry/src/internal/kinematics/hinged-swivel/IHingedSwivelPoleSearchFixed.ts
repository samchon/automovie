/** The argument of `prepareSearch`. */
export interface IHingedSwivelPoleSearchFixed<T> {
  better: (a: T, b: T) => boolean;
  refine: (probe: (angle: number) => T, angle: number) => T;
  step: number;
  direct?: boolean;
}
