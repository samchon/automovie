import type { ILevelSide } from "./ILevelSide";

/** A node of a load that may move. */
export interface ILoadNode {
  /** Part of the time that it stands for, above 0. */
  readonly share: number;

  /** What bears it, as the greatest way along each direction from where it is. */
  readonly sides: readonly ILevelSide[];
}
