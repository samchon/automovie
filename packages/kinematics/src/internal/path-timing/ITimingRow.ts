import type { ITimingReach } from "./ITimingReach";

/** One bound of a cell: `left` times its first squared rate plus `right` times its last is 1 at most. */
export interface ITimingRow extends Pick<ITimingReach, "track" | "by"> {
  readonly left: number;
  readonly right: number;
}
