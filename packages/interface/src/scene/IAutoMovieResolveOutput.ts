import type { IAutoMovieDriver } from "../core/IAutoMovieDriver";
import type { IAutoMovieResolveMiss } from "./IAutoMovieResolveMiss";
import type { IAutoMovieResolveViolation } from "./IAutoMovieResolveViolation";

/**
 * Caller-owned numerical frame maps and diagnostic arrays. World matrices are
 * column-major; unexecuted drivers remain explicit rather than disappearing
 * from resolution.
 */
export interface IAutoMovieResolveOutput {
  /** Node id → world matrix (`number[16]`, column-major). */
  world: Map<string, number[]>;

  /** Node id → morph-target weights, for nodes whose `weights` channel animated. */
  weights: Map<string, number[]>;

  /**
   * Every value found beyond its bound: first those that were clamped, in
   * channel and component order, then those that stay beyond it.
   */
  violations: IAutoMovieResolveViolation[];

  /**
   * Every goal of an IK driver missed by more than 0.0001 m, in the order of
   * the drivers. Empty where all are met.
   */
  misses: IAutoMovieResolveMiss[];

  /**
   * Drivers not advanced by this pass: malformed two-bone chains. The returned
   * array keeps their borrowed descriptors visible.
   */
  deferredDrivers: IAutoMovieDriver[];
}
