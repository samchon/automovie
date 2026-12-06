import type { ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";
import type { ILeggedTableSlot } from "../leggedTable-operations/ILeggedTableSlot";
import { readLeggedTableLead } from "../leggedTable-operations/readLeggedTableLead";

/**
 * How far into its first stride a departure from a stand begins, in turns:
 * so far that the first foot to move lifts at the start. In a symmetrical
 * gait that foot is a fore, the reference fore when it is one, as dressage
 * horses always moved off from the halt with a forelimb (Argue and Clayton,
 * "A preliminary study of transitions between the walk and trot in dressage
 * horses", Acta Anatomica 146:179-182, 1993); in a leaded gait it is the
 * trailing hind, which lands first in the stride, as a horse starts a gallop
 * from a hindlimb (Bertram and Gutmann, "Motions of the running horse and
 * cheetah revisited", J R Soc Interface 6:549-559, 2009).
 */
export function prepareLeggedStrideDeparture<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  gait: Gait,
): (slots: readonly ILeggedTableSlot[]) => number {
  if (!reading.quadruped)
    return (slots: readonly ILeggedTableSlot[]): number =>
      slots.reduce(
        (earliest: number, slot: ILeggedTableSlot): number =>
          Math.min(earliest, slot.touchdown + slot.duty - 1),
        Infinity,
      );
  const limbs: readonly { pair: string }[] = reading.table.limbs;
  // The hinds of a leaded gait, whose earliest touchdown moves first, or
  // the reference fore of a symmetrical one.
  const hinds: number[] = [];
  limbs.forEach((limb: { pair: string }, e: number): void => {
    if (limb.pair === "hind") hinds.push(e);
  });
  const leaded: boolean = readLeggedTableLead(reading, gait);
  const fore: number = limbs.findIndex(
    (limb: { pair: string }): boolean => limb.pair === "fore",
  );
  return (slots: readonly ILeggedTableSlot[]): number => {
    let first: number = fore;
    if (leaded) {
      first = -1;
      for (const e of hinds)
        if (first < 0 || slots[e]!.touchdown < slots[first]!.touchdown)
          first = e;
    }
    return slots[first]!.touchdown + slots[first]!.duty - 1;
  };
}
