import type { IArcCell } from "./IArcCell";

/** Serializable arc-length and transport evidence, including authored span boundaries. */
export interface ISpatialPathTable {
  readonly cells: readonly IArcCell[];
  readonly length: number;
  readonly closure: number;
  readonly ends: readonly number[];
  readonly closed: boolean;
}
