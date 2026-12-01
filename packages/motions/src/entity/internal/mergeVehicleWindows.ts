import type { IVehicleWindow } from "./IVehicleWindow";

/*
 * Merge overlapping stretches; a merged stretch parks as its first stretch
 * does.
 */
export function mergeVehicleWindows(
  windows: readonly IVehicleWindow[],
): IVehicleWindow[] {
  const sorted: IVehicleWindow[] = [...windows].sort(
    (a: IVehicleWindow, b: IVehicleWindow): number => a.from - b.from,
  );
  const merged: IVehicleWindow[] = [];
  for (const window of sorted) {
    const last: IVehicleWindow | undefined = merged.at(-1);
    if (last !== undefined && window.from <= last.to)
      last.to = Math.max(last.to, window.to);
    else merged.push({ ...window });
  }
  return merged;
}
