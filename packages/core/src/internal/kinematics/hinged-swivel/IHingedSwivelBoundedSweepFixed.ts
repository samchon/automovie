import type { IHingedSwivelScore } from "./IHingedSwivelScore";

/** The argument of `prepareSweep`. */
export interface IHingedSwivelBoundedSweepFixed<T extends IHingedSwivelScore> {
  better: (a: T, b: T) => boolean;
  refine: (probe: (angle: number) => T, angle: number) => T;
  tie?: number;
}
