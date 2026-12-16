import type { IAutoMovieMotionOccurrence } from "@automovie/interface";

/** A bound operation and its immediate dependency from one successful run. */
export interface IFlightGeneration<Input, Dependency, Value> {
  /** Immutable input owner. */
  readonly input: Input;

  /** Owner revision at binding, detached from the binding object. */
  readonly generation: number;

  /** Previous stage in this particular launch. */
  readonly dependency: Dependency;

  /** Internal result, never published by reference. */
  readonly value: Value;

  /** Original producer, recorded only when tracing is enabled. */
  readonly producer?: IAutoMovieMotionOccurrence;

  /**
   * Binding that prepared the original value, when traced.
   *
   * @minimum 1
   */
  readonly producerGeneration?: number;
}
