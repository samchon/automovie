import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import type { IMotionGroupMember } from "./IMotionGroupMember";

/** A group's variables as one vector. */
export interface IMotionGroupLayout {
  /** The steps whose values are variables, ascending. */
  readonly free: readonly number[];

  /** A variable's place in the vector; undefined at a fixed step. */
  at(step: number, member: number, variable: number): number | undefined;

  /** A member's values at a step. */
  read(x: readonly number[], step: number, member: number): readonly number[];

  /** Every member placed at a step. */
  place(
    x: readonly number[],
    step: number,
  ): readonly IMotionGroupMember.IPlacement[];

  /** Rates by member and variable at a free step, as slopes of the vector. */
  slopes(
    step: number,
    rates: ReadonlyMap<number, readonly number[]>,
  ): Pick<IHumanSequentialConvexRow, "index" | "slope">;
}
