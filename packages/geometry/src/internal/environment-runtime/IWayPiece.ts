import type { IPassageLine } from "./IPassageLine";

/** A flat piece of a way between two lines across one of its legs. */
export interface IWayPiece {
  /** Level behind the place where the leg begins, climbing, or level before the place where it ends. */
  readonly part: "start" | "climb" | "end";

  /** Which piece of its part it is, and of how many, from 1. A flight has one piece for each step. */
  readonly index: number;

  /** Pieces of its part. */
  readonly count: number;

  readonly near: IPassageLine;
  readonly far: IPassageLine;

  /** The heights before and behind a step; absent elsewhere. */
  readonly tread?: readonly [number, number];
}
