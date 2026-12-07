/**
 * Copy the authored ordered production live-soft id list. A repeated id
 * throws; id existence and moving-boundary compatibility belong to shot
 * selection.
 */
export function readProductionLiveWearableSoftBodies(
  selected: readonly string[],
): string[] {
  for (const [index, entry] of selected.entries())
    if (selected.slice(0, index).includes(entry))
      throw new Error(
        `simulation.liveWearableSoftBodies repeats domain id "${entry}".`,
      );
  return [...selected];
}
