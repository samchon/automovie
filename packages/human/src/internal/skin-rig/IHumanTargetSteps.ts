/** Ordered targets that pause between keys while contact workers run. */
export interface IHumanTargetSteps<T> {
  /** Continue while there is independent work in flight. */
  advance(pending?: () => boolean): void;
  /** Drain outstanding keys and return the same result on every call. */
  finish(): T;
}
