/** Outcome of one declared fact. */
export interface IEventMeasure {
  readonly holds: boolean;
  /** Metres or degrees, or null when the fact could not be measured. */
  readonly value: number | null;
  /** Why the fact does not hold. Empty when it holds. */
  readonly reason: string;
}
