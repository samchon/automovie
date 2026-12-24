import type { IMovedFreedom } from "./IMovedFreedom";
import type { IMovingFrame } from "./IMovingFrame";

/** All links of a body in motion, with the direction in which each coordinate moves what hangs on it. */
export interface IMovedBody {
  /** Its links by number. */
  readonly links: readonly IMovingFrame[];

  /** Its coordinates by number, `null` for one that moves no link. */
  readonly freedoms: readonly (IMovedFreedom | null)[];

  /** Read the value of a coordinate by its number. */
  readonly value: (coordinate: number) => number;

  /** The links that came off. Their joints move nothing and bear nothing. */
  readonly parted: ReadonlySet<number>;
}
