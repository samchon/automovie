import type { ILevelPoint } from "./ILevelPoint";

/** A place that the whole load can reach, and what bears it there. */
export interface ILoadPlace extends ILevelPoint {
  /** Numbers of the contacts that bear a force. */
  readonly bearers: readonly number[];
}
