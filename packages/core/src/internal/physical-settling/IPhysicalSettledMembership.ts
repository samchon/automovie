import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";

/** Ordered membership accompanying the frame and checkpoint pose storage. */
export interface IPhysicalSettledMembership {
  /** The number of settled bodies. */
  readonly size: number;

  /** The settled body indices in ascending order. */
  owners(): readonly number[];

  /** Write a body's held pose, or clear it with `undefined`. */
  write(
    at: number,
    held: IAutoMovieCorePhysicalBinding["settled"][number],
  ): void;
}
