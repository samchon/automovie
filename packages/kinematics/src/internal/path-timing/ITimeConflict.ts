import type { ITimeEdge } from "./ITimeEdge";

/** A closed directed witness with its exact weight enclosure in grid units. */
export interface ITimeConflict {
  readonly success: false;
  readonly type: "cycle" | "indeterminate";
  readonly path: readonly ITimeEdge[];
  readonly low: bigint;
  readonly high: bigint;
}
