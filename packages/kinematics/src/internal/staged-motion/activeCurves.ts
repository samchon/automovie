import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { IPlayback } from "./IPlayback";
import type { ISection } from "./ISection";
import type { ITimeGroup } from "./ITimeGroup";

/** Select the columns used between cuts without rebuilding clocks or copying cubics. */
export function activeCurves(
  motion: IAutoMovieStagedMotion,
  sections: readonly ISection[],
  curves: Int32Array,
  coordinates: IPlayback["coordinates"],
  groups: IPlayback["groups"],
  terminals: IPlayback["terminals"],
): NonNullable<IPlayback["active"]> {
  const bySlot = new Map<number, { clock: number; column: number }>();
  for (const [clock, group] of groups.entries())
    for (const [column, slot] of group.slots.entries())
      bySlot.set(slot, { clock, column });
  const final = new Map(terminals.map((cut) => [cut.slot, cut] as const));
  const clocks: ITimeGroup[] = groups.map((group, clock) => ({ ...group, clock }));
  const plans: NonNullable<IPlayback["active"]>[number][] = [];
  let previous: ISection | undefined;
  for (const section of sections) {
    if (previous && section.placements === previous.placements && section.order === previous.order) {
      plans.push(plans[plans.length - 1]!);
      continue;
    }
    previous = section;
    const used = new Set<number>();
    const columns = new Map<number, number[]>();
    const ends: IPlayback["terminals"][number][] = [];
    let firstTerminal: number = Infinity;
    const include = (slot: number, width: number): void => {
      if (used.has(slot)) return;
      used.add(slot);
      const cut = final.get(slot);
      if (cut) {
        firstTerminal = Math.min(firstTerminal, cut.second);
        ends.push(cut);
      }
      const start = bySlot.get(slot);
      if (!start) return;
      // Each curve occupies consecutive columns within its clock.
      let list = columns.get(start.clock);
      if (!list) columns.set(start.clock, (list = []));
      for (let i = 0; i < width; ++i) list.push(start.column + i);
    };
    for (const number of section.order) {
      const placementIndex: number = section.placements[number]!;
      if (placementIndex < 0) continue;
      const root = motion.bodies[number]!.placements[placementIndex]!;
      include(curves[root.place]!, 3);
      include(curves[root.attitude]!, 4);
      for (const part of section.parted[number]!) {
        include(curves[part.place]!, 3);
        include(curves[part.attitude]!, 4);
      }
      for (const slot of coordinates[number]!) include(slot, 1);
    }
    const selected: ITimeGroup[] = [];
    for (const [clock, list] of columns) {
      const group = clocks[clock]!;
      selected.push(list.length === group.width
        ? group
        : { ...group, columns: Int32Array.from(list) });
    }
    if (ends.length > 1) ends.sort((a, b) => a.second - b.second);
    plans.push({ groups: selected, terminals: ends, firstTerminal });
  }
  return plans;
}
