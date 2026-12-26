import type { IPosedRig } from "./IPosedRig";

/** One scalar of a pose, optionally one component of a joint reading. */
export interface IRigValueReader {
  (pose: IPosedRig): number;

  /** A consumer of several axes can decompose this turn once in its own evaluation. */
  readonly reading?: IJointReading;
}

interface IJointReading {
  readonly angles: (pose: IPosedRig) => readonly number[];
  readonly axis: number;
}
