import type { IAutoMovieGaitTable, IAutoMovieMotionLegged } from "@automovie/interface";
import type { ILeggedTableReading } from "./ILeggedTableReading";
import type { ILeggedTableSlot } from "./ILeggedTableSlot";
import { LEGGED_TOGETHER } from "./LEGGED_TOGETHER";
import { wrapLeggedTablePhase } from "./wrapLeggedTablePhase";

/**
 * The diagonal and lateral pairs of a footfall row: a fore and a hind whose
 * touchdowns differ by less than `TOGETHER` of a stride.
 */
export function readLeggedTablePairs<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  slots: readonly ILeggedTableSlot[],
): { fore: number; pair: IAutoMovieMotionLegged.IPair<Effector> }[] {
  const limbs: readonly IAutoMovieGaitTable.ILimb<Effector, string>[] =
    reading.table.limbs;
  // Each pair with the table's index of its fore limb.
  const found: {
    fore: number;
    pair: IAutoMovieMotionLegged.IPair<Effector>;
  }[] = [];
  limbs.forEach(
    (fore: IAutoMovieGaitTable.ILimb<Effector, string>, i: number): void => {
      if (fore.pair !== "fore") return;
      limbs.forEach(
        (hind: IAutoMovieGaitTable.ILimb<Effector, string>, j: number): void => {
          if (hind.pair !== "hind") return;
          const apart: number = wrapLeggedTablePhase(
            slots[j]!.touchdown - slots[i]!.touchdown,
          );
          if (Math.min(apart, 1 - apart) >= LEGGED_TOGETHER) return;
          found.push({
            fore: i,
            pair: {
              type: fore.side === hind.side ? "lateral" : "diagonal",
              side: fore.side,
              fore: fore.effector,
              hind: hind.effector,
            },
          });
        },
      );
    },
  );
  return found;
}
