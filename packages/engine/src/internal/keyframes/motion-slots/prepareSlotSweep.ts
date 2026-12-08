import type { IAutoMovieMotionSlot } from "@automovie/interface";

import type { ISlotSweepEvent } from "./ISlotSweepEvent";

/**
 * One slot's sweep. Events sort by second, then closings before openings,
 * then claim order, so the open set at every instant is a function of the
 * input alone.
 */
export function prepareSlotSweep(
  slot: IAutoMovieMotionSlot.ISlot,
): (
  claims: readonly IAutoMovieMotionSlot.IClaim[],
) => IAutoMovieMotionSlot.IAdmission | null {
  const { capacity, load }: IAutoMovieMotionSlot.ISlot = slot;
  return (
    claims: readonly IAutoMovieMotionSlot.IClaim[],
  ): IAutoMovieMotionSlot.IAdmission | null => {
    const events: ISlotSweepEvent[] = claims
      .flatMap(
        (
          claim: IAutoMovieMotionSlot.IClaim,
          index: number,
        ): ISlotSweepEvent[] => [
          { time: claim.start, opens: 1, index },
          { time: claim.end, opens: 0, index },
        ],
      )
      .sort(
        (a: ISlotSweepEvent, b: ISlotSweepEvent): number =>
          a.time - b.time || a.opens - b.opens || a.index - b.index,
      );
    let open: number[] = [];
    for (const event of events) {
      // An empty window (`end` equal to `start`) closes before it opens.
      open = open.filter((index: number): boolean => index !== event.index);
      if (event.opens === 0) continue;
      open.push(event.index);
      const conflicts: IAutoMovieMotionSlot.IClaim[] = open.map(
        (index: number): IAutoMovieMotionSlot.IClaim => claims[index]!,
      );
      if (open.length > capacity)
        return { success: false, type: "capacity", conflicts };
      const weight: number = conflicts.reduce(
        (sum: number, claim: IAutoMovieMotionSlot.IClaim): number =>
          sum + (claim.weight ?? 0),
        0,
      );
      if (weight > load) return { success: false, type: "load", conflicts };
    }
    return null;
  };
}
