import type { ITimingSegment } from "./ITimingSegment";

/** A course of constant changes of acceleration. */
export interface IJerkCourse {
  /** Seconds that it takes. */
  readonly seconds: number;

  /** How far its changes of speed go, without the time at one speed. */
  readonly way: number;

  /** Its parts in order. One without time may be among them. */
  readonly segments: readonly ITimingSegment[];
}
