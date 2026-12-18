import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";

/**
 * The takeoff a flight of a chained group leaves from.
 *
 * It is the nearest takeoff before the flight in the group, unless another
 * flight lies between them and has already left from it. A flight with neither
 * before it leaves from a takeoff that one of the group's `over` slots holds.
 *
 * @param group The group's operations, in order.
 * @param at The flight's index in the group.
 * @param over The slots the group is layered over.
 * @param slot The operand index of the takeoff a slot holds, if it holds one.
 * @returns Where the takeoff is: in the group, or among the bound operands;
 *   none when the flight follows no takeoff.
 */
export function findHumanChainedTakeoff(
  group: readonly IAutoMovieMotionHumanOperand<string>[],
  at: number,
  over: readonly number[] | undefined,
  slot: (slot: number) => number | undefined,
): findHumanChainedTakeoff.Found | undefined {
  for (let i: number = at - 1; i >= 0; --i) {
    const type: IAutoMovieMotionHumanOperand["type"] = group[i]!.type;
    if (type === "flightTakeoff") return { type: "group", index: i };
    if (type === "flight") return undefined;
  }
  for (const each of over ?? []) {
    const index: number | undefined = slot(each);
    if (index !== undefined) return { type: "operand", index };
  }
  return undefined;
}

/** Companion types of {@link findHumanChainedTakeoff}. */
export namespace findHumanChainedTakeoff {
  /** Where a takeoff is: its index in the group, or among the bound operands. */
  export interface Found {
    /** In the group, or among the bound operands. */
    readonly type: "group" | "operand";

    /** Its index there. */
    readonly index: number;
  }
}
