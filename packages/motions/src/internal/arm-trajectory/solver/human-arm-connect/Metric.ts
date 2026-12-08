/**
 * A number of two states: a distance or a segment count.
 */
export type Metric = (a: readonly number[], b: readonly number[]) => number;
