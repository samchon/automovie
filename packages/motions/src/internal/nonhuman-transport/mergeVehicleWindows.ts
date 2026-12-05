import type { IVehicleWindow } from "./IVehicleWindow";

/**
 * Merge overlapping stretches; a merged stretch parks as its first stretch
 * does.
 */
export function mergeVehicleWindows(
  windows: readonly IVehicleWindow[],
): IVehicleWindow[] {
  const sorted: IVehicleWindow[] = [...windows].sort(
    (a: IVehicleWindow, b: IVehicleWindow): number => a.start - b.start,
  );
  const merged: IVehicleWindow[] = [];
  for (const window of sorted) {
    const last: IVehicleWindow | undefined = merged.at(-1);
    if (last !== undefined && window.start <= last.end)
      last.end = Math.max(last.end, window.end);
    else merged.push({ ...window });
  }
  return merged;
}
